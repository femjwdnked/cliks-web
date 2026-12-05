"""
Revisión ESTÁTICA de la página (sin navegador, tarda un segundo):  python pruebas/revisar_sitio.py

Atrapa los descuidos que sólo se notan cuando ya está publicado: una imagen que no existe, un enlace roto entre páginas, una página sin título,
una dirección «http» (sin candado) mezclada en una página «https», un precio que ya no coincide en dos lugares, o una página de prueba que se
volvió pública por error. Sale con código 1 si algo falla (así lo usa GitHub antes de publicar).
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

RAIZ = Path(__file__).resolve().parent.parent
PAGINAS = sorted(RAIZ.glob("*.html"))
PRIVADAS = {"c.html", "gracias.html", "panel.html", "sin-internet.html"}          # no se indexan: llevan noindex y están en robots.txt
# Páginas que todavía no llevan su Content-Security-Policy (dic-2026: estaban en revisión legal y no se tocaron). Quitar de aquí al ponérsela.
CSP_PENDIENTE: set[str] = set()
fallas: list[str] = []


def falla(donde: str, que: str) -> None:
    fallas.append(f"{donde}: {que}")


class Lector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.enlaces, self.recursos, self.ids, self.imagenes_sin_alt = [], [], set(), []
        self.titulo, self.meta, self.en_titulo, self.lang = "", {}, False, None
        self.scripts_en_linea, self.manejadores_en_linea = 0, []

    def handle_starttag(self, etiqueta, atributos):
        a = dict(atributos)
        if "id" in a:
            self.ids.add(a["id"])
        if etiqueta == "html":
            self.lang = a.get("lang")
        if etiqueta == "title":
            self.en_titulo = True
        if etiqueta == "meta" and a.get("name"):
            self.meta[a["name"]] = a.get("content", "")
        if etiqueta == "a" and a.get("href"):
            self.enlaces.append(a["href"])
        if etiqueta in ("img", "script", "source", "video", "link") and (a.get("src") or a.get("href") or a.get("poster")):
            self.recursos.append(a.get("src") or a.get("href") or a.get("poster"))
        # Content-Security-Policy: nada de JavaScript escrito dentro de la página (ni <script> sin src, ni onclick="…").
        if etiqueta == "script" and not a.get("src") and (a.get("type") or "text/javascript") != "application/ld+json":
            self.scripts_en_linea += 1
        self.manejadores_en_linea += [n for n in a if n.lower().startswith("on")]
        if etiqueta == "img" and "alt" not in a:
            self.imagenes_sin_alt.append(a.get("src", "?"))

    def handle_endtag(self, etiqueta):
        if etiqueta == "title":
            self.en_titulo = False

    def handle_data(self, datos):
        if self.en_titulo:
            self.titulo += datos


def _existe(origen: Path, destino: str) -> bool:
    ruta = urlparse(destino).path
    if not ruta:
        return True
    return ((origen.parent / unquote(ruta)).resolve() if not ruta.startswith("/") else (RAIZ / unquote(ruta[1:])).resolve()).exists()


def _politicas_csp_meta(html: str) -> list[str]:
    encontradas: list[str] = []
    for etiqueta in re.findall(r"<meta\b[^>]*>", html, flags=re.I):
        if not re.search(r'\bhttp-equiv\s*=\s*["\']Content-Security-Policy["\']', etiqueta, flags=re.I):
            continue
        m = re.search(r'\bcontent\s*=\s*"([^"]*)"', etiqueta, flags=re.I)
        if not m:
            m = re.search(r"\bcontent\s*=\s*'([^']*)'", etiqueta, flags=re.I)
        if m:
            encontradas.append(m.group(1))
    return encontradas


lectores: dict[str, Lector] = {}
for pagina in PAGINAS + [RAIZ / "app" / "index.html"]:
    texto = pagina.read_text(encoding="utf-8")
    l = Lector()
    l.feed(texto)
    lectores[str(pagina.relative_to(RAIZ))] = l
    if l.scripts_en_linea:
        falla(pagina.name, f"tiene {l.scripts_en_linea} <script> escrito(s) dentro de la página: muévelo(s) a un archivo .js (la CSP los bloquea)")
    if l.manejadores_en_linea:
        falla(pagina.name, f"tiene manejadores en línea ({', '.join(sorted(set(l.manejadores_en_linea)))}): usa addEventListener en un .js")
    politicas = _politicas_csp_meta(texto)
    if not politicas and pagina.name not in CSP_PENDIENTE:
        falla(pagina.name, "falta <meta http-equiv=\"Content-Security-Policy\"> (cada página pública lleva su candado)")
    for politica in politicas:
        directivas = {d.strip().split()[0].lower(): d.strip() for d in politica.split(";") if d.strip()}
        guion = directivas.get("script-src") or directivas.get("default-src", "")
        if "'unsafe-inline'" in guion or "'unsafe-eval'" in guion or "*" in guion.split():
            falla(pagina.name, f"la CSP deja correr código en línea o de cualquier lado: {guion}")
        if "object-src" not in directivas and "'none'" not in directivas.get("default-src", ""):
            falla(pagina.name, "la CSP tiene que poner object-src 'none'")
        if "base-uri" not in directivas:
            falla(pagina.name, "la CSP tiene que poner base-uri")
        if re.search(r"(?i)(?:^|;)\s*frame-ancestors\b", politica):
            falla(pagina.name, "frame-ancestors no sirve en <meta>; va en cabecera HTTP (Cloudflare)")
    if pagina.parent != RAIZ:
        continue
    if not l.lang:
        falla(pagina.name, "el <html> no dice su idioma (lang)")
    if not l.titulo.strip():
        falla(pagina.name, "no tiene <title>")
    if pagina.name not in PRIVADAS | {"404.html"} and not l.meta.get("description"):
        falla(pagina.name, "no tiene meta description")
    if pagina.name in PRIVADAS and "noindex" not in l.meta.get("robots", ""):
        falla(pagina.name, "es una página privada y no lleva noindex")
    for img in l.imagenes_sin_alt:
        falla(pagina.name, f"imagen sin texto alternativo: {img}")
    for destino in l.enlaces + l.recursos:
        if destino.startswith(("http://",)):
            falla(pagina.name, f"dirección sin https: {destino}")
        if destino.startswith(("https://", "mailto:", "tel:", "data:", "javascript:")) or destino.startswith("#"):
            continue
        if not _existe(pagina, destino):
            falla(pagina.name, f"apunta a algo que no existe: {destino}")
    for ancla in re.findall(r'href="#([^"]+)"', texto):
        if ancla not in l.ids:
            falla(pagina.name, f"enlace a una sección que no existe: #{ancla}")

# El mapa del sitio sólo lista páginas que existen y que son públicas.
mapa = (RAIZ / "sitemap.xml").read_text(encoding="utf-8")
for url in re.findall(r"<loc>https://cliks\.mx/?([^<]*)</loc>", mapa):
    archivo = url or "index.html"
    if not (RAIZ / archivo).exists():
        falla("sitemap.xml", f"lista una página que no existe: {archivo}")
    if archivo in PRIVADAS:
        falla("sitemap.xml", f"lista una página privada: {archivo}")
robots = (RAIZ / "robots.txt").read_text(encoding="utf-8")
for privada in PRIVADAS:
    if f"Disallow: /{privada}" not in robots:
        falla("robots.txt", f"no oculta {privada}")

# Los precios que se anuncian tienen que ser los mismos en la portada y en los términos (esto ya se descuadró una vez al cambiar de precio).
# Dos escalones: LISTA (lo que la portada muestra de arranque) y LANZAMIENTO (las primeras 10 ventas; lo dice el servidor y lo explican los términos).
LISTA = {1: 99, 3: 269, 6: 479, 12: 899}
LANZAMIENTO = {1: 69, 3: 180, 6: 330, 12: 499}
# El JavaScript de la portada vive en portada.js (la CSP no deja código dentro de la página): las revisiones de código leen los dos.
portada_html, terminos = (RAIZ / "index.html").read_text(encoding="utf-8"), (RAIZ / "terminos.html").read_text(encoding="utf-8")
portada = portada_html + "\n" + (RAIZ / "portada.js").read_text(encoding="utf-8")
for meses, precio in LISTA.items():
    if not re.search(rf"{meses}:\s*\{{[^}}]*precio:\s*{precio}\b[^}}]*lista:\s*{precio}\b", portada):
        falla("index.html", f"el plan de {meses} mes(es) no arranca con el precio de lista ${precio}")
    if f"${precio} MXN" not in terminos:
        falla("terminos.html", f"no menciona el precio de lista ${precio}")
for meses, precio in LANZAMIENTO.items():
    if f"${precio} MXN" not in terminos:
        falla("terminos.html", f"no menciona el precio de lanzamiento ${precio}")
if "IVA" not in re.sub(r"<[^>]+>", " ", terminos) or not re.search(r"\bIVA incluido\b", portada):
    falla("index.html / terminos.html", "tiene que decir «IVA incluido» junto al precio y en los términos")
# La promoción sólo se enciende cuando el servidor lo confirma: tiene que existir el pedido a /precios, los avisos (ocultos de arranque) y el 409.
for pieza, que in (('fetch(SERVIDOR + "/precios")', "pide los precios al servidor"), ('id="promo"', "tiene el aviso de promoción en los precios"),
                   ('id="promo-hero"', "tiene el aviso de promoción en la portada"), ("precio_mostrado_centavos", "manda el precio que la persona vio"),
                   ("respuesta.status === 409", "maneja el aviso de «los precios cambiaron»")):
    if pieza not in portada:
        falla("index.html", f"no {que}")
for aviso in ('id="promo" class="pc-promo" hidden', 'id="promo-hero" class="h4-promo" hidden'):
    if aviso not in portada_html:
        falla("index.html", f"el aviso de promoción no arranca oculto ({aviso.split()[0]}): se vería una promoción sin que el servidor la confirme")
visible = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", "", portada_html, flags=re.S)
if re.search(r"asiento|\$4\b|por persona adicional", visible, re.I):
    falla("index.html", "todavía habla de «asientos» o de un cobro por persona adicional (ya no se vende así)")
# Precios y gráfica del panel: datos del servidor como texto, no pegados en innerHTML (revisión XSS).
if "precioConTachado" not in portada or "Number.isFinite" not in portada:
    falla("index.html", "los precios del servidor tienen que pintarse como texto (precioConTachado / Number.isFinite)")
# El panel de control vive en el servidor (/admin/panel). En cliks.mx sólo queda una página que lleva allá:
# nada de código de administración ni sesiones guardadas en el navegador del sitio público.
panel = (RAIZ / "panel.html").read_text(encoding="utf-8") + (RAIZ / "panel.js").read_text(encoding="utf-8")
for pieza in ("/admin/entrar", "/admin/codigos", "/admin/cancelar", "localStorage.setItem", "Authorization"):
    if pieza in panel:
        falla("panel.html", f"no debe tener código de administración en el sitio público ({pieza}); el panel vive en el servidor")
if "https://servidor-licencias-37nv.onrender.com/admin/panel" not in panel:
    falla("panel.html", "tiene que llevar al panel del servidor (/admin/panel)")
# Tras /clientes/pagar sólo se sigue un enlace de Stripe o de este mismo sitio (anti-phishing).
if "urlDePagoSegura" not in portada or "checkout.stripe.com" not in portada:
    falla("index.html", "tiene que validar url_de_pago (urlDePagoSegura / checkout.stripe.com) antes de redirigir")
if "window.location.href = datos.url_de_pago" in portada:
    falla("index.html", "no debe redirigir a url_de_pago sin pasarlo por urlDePagoSegura")
# Panel: CSP y sin filtrar el referrer hacia el servidor.
if "Content-Security-Policy" not in panel:
    falla("panel.html", "falta Content-Security-Policy")
if 'name="referrer" content="no-referrer"' not in panel:
    falla("panel.html", "falta referrer=no-referrer")
# _headers NO se aplica en GitHub Pages: si existe, tiene que decirlo (para que nadie crea que protege algo).
cabeceras = RAIZ / "_headers"
if cabeceras.exists() and "NO SE APLICA" not in cabeceras.read_text(encoding="utf-8"):
    falla("_headers", "tiene que avisar que NO se aplica en GitHub Pages (las cabeceras reales viven en Cloudflare)")

# Los Cliks (la mascota) de colores: el azul es el principal (portada, ícono de la app y asistente de ayuda); CUALQUIER otro color sólo puede
# aparecer UNA vez en todo el sitio, para que nada parezca repetido. Y cada color que se pida tiene que tener su imagen.
usos: dict[str, list[str]] = {}
for nombre, texto in ((p.name, p.read_text(encoding="utf-8")) for p in PAGINAS):
    for color in re.findall(r"imagenes/mascota-(\w+)\.webp", texto) + re.findall(r'data-color="(\w+)"', texto):
        usos.setdefault("cuerpo" if color == "cuerpo" else color, []).append(nombre)
        if color != "cuerpo" and not (RAIZ / "imagenes" / f"mascota-{color}.webp").exists():
            falla(nombre, f"pide un Clik «{color}» y no existe imagenes/mascota-{color}.webp")
for color, donde in usos.items():
    if color != "cuerpo" and len(donde) > 1:
        falla("mascotas", f"el color «{color}» se repite ({', '.join(donde)}): cada color de Clik, aparte del azul, va una sola vez")

if fallas:
    print("✘ La página tiene problemas:\n  - " + "\n  - ".join(fallas))
    sys.exit(1)
print(f"✔ {len(PAGINAS)} páginas revisadas: enlaces, imágenes, títulos, mapa del sitio, páginas privadas y precios, todo en orden.")
