import os
import time
import json
import requests
from PIL import Image, ImageDraw, ImageFont

# ==========================================
# CONFIGURACIÓN
# ==========================================
BASE_URL = "http://146.83.198.35:1303/api"
EMAIL_DUENO = "dueno@ejemplo.com"
PASSWORD_DUENO = "ejemplo123456"
CARPETA_SALIDA = "capturas_inventario"

os.makedirs(CARPETA_SALIDA, exist_ok=True)


def renderizar_captura_individual(indice, titulo, metodo, url, req_body, resp, esperado):
    ancho = 1100
    ok = resp.status_code == esperado

    try:
        resp_txt = json.dumps(resp.json(), indent=2, ensure_ascii=False)
    except Exception:
        resp_txt = resp.text

    req_txt = json.dumps(req_body, indent=2, ensure_ascii=False) if req_body is not None else "(Sin Body / Query directa)"

    lineas_req = req_txt.splitlines()[:14]
    lineas_resp = resp_txt.splitlines()[:22]

    alto = 240 + (len(lineas_req) * 20) + (len(lineas_resp) * 20)
    img = Image.new("RGB", (ancho, alto), color=(24, 24, 27))
    draw = ImageDraw.Draw(img)

    try:
        f_bold = ImageFont.truetype("consola.ttf", 16)
        f_reg = ImageFont.truetype("consola.ttf", 14)
        f_title = ImageFont.truetype("consola.ttf", 18)
    except Exception:
        f_bold = f_reg = f_title = ImageFont.load_default()

    # Barra superior tipo Postman
    draw.rectangle([0, 0, ancho, 55], fill=(39, 39, 42))
    draw.text((25, 17), f"CASO #{indice:02d}: {titulo}", fill=(250, 250, 250), font=f_title)

    # Barra de URL y Método
    colores_metodo = {
        "GET": (34, 197, 94),
        "POST": (234, 179, 8),
        "PATCH": (168, 85, 247),
        "DELETE": (239, 68, 68),
    }
    c_met = colores_metodo.get(metodo, (59, 130, 246))
    draw.rectangle([25, 72, 115, 108], fill=c_met)
    draw.text((38, 81), metodo, fill=(15, 15, 15), font=f_bold)

    draw.rectangle([125, 72, ancho - 25, 108], fill=(39, 39, 42), outline=(63, 63, 70))
    draw.text((140, 82), url, fill=(228, 228, 231), font=f_reg)

    # Sección Request
    y = 128
    draw.text((25, y), "REQUEST BODY (JSON):", fill=(161, 161, 170), font=f_bold)
    y += 26
    draw.rectangle([25, y, ancho - 25, y + len(lineas_req) * 20 + 16], fill=(18, 18, 21), outline=(50, 50, 56))
    for linea in lineas_req:
        draw.text((38, y + 8), linea[:115], fill=(147, 197, 253), font=f_reg)
        y += 20

    # Sección Response + Status Badge
    y += 28
    draw.text((25, y), "RESPONSE:", fill=(161, 161, 170), font=f_bold)
    badge_bg = (22, 163, 74) if ok else (220, 38, 38)
    status_label = f"Status: {resp.status_code} (Esperado: {esperado}) {'✔ PASS' if ok else '✖ FAIL'}"
    draw.rectangle([ancho - 360, y - 4, ancho - 25, y + 24], fill=badge_bg)
    draw.text((ancho - 348, y + 1), status_label, fill=(255, 255, 255), font=f_bold)

    y += 30
    draw.rectangle([25, y, ancho - 25, y + len(lineas_resp) * 20 + 16], fill=(18, 18, 21), outline=(50, 50, 56))
    for linea in lineas_resp:
        draw.text((38, y + 8), linea[:115], fill=(134, 239, 172) if ok else (252, 165, 165), font=f_reg)
        y += 20

    nombre_archivo = os.path.join(CARPETA_SALIDA, f"{indice:02d}_{metodo}_{titulo.replace(' ', '_')[:35]}.png")
    img.save(nombre_archivo)
    print(f"[{'PASS' if ok else 'FAIL'}] Guardada: {nombre_archivo}")


def ejecutar_todo():
    s = requests.Session()
    ts = int(time.time())
    serie = f"SN-FULL-{ts}"

    # 01. Login
    body_login = {"email": EMAIL_DUENO, "password": PASSWORD_DUENO}
    r = s.post(f"{BASE_URL}/auth/login", json=body_login)
    renderizar_captura_individual(1, "Login_Autenticacion_JWT", "POST", f"{BASE_URL}/auth/login", body_login, r, 200)
    if r.status_code != 200:
        return
    s.headers.update({"Authorization": f"Bearer {r.json()['token']}"})

    # Obtener un evento real para RF7 (autorizar-salida)
    r_ev = s.get(f"{BASE_URL}/eventos")
    eventos = r_ev.json() if r_ev.status_code == 200 else []
    evento_id = eventos[0]["id"] if eventos else "1"

    # 02. Listar equipos
    r = s.get(f"{BASE_URL}/inventario/equipos")
    renderizar_captura_individual(2, "Listar_Equipos_Inventario", "GET", f"{BASE_URL}/inventario/equipos", None, r, 200)

    # 03. Crear equipo válido (RF9)
    b_eq = {"nombre": "Cámara Sony FX6", "tipo": "Cámara", "serie": serie, "estado": "Disponible", "valorReposicion": 5200000}
    r = s.post(f"{BASE_URL}/inventario/equipos", json=b_eq)
    renderizar_captura_individual(3, "Crear_Equipo_Valido_RF9", "POST", f"{BASE_URL}/inventario/equipos", b_eq, r, 201)
    eq_id = r.json().get("id", 1)

    # 04. Serie duplicada (409)
    r = s.post(f"{BASE_URL}/inventario/equipos", json=b_eq)
    renderizar_captura_individual(4, "Rechazar_Serie_Duplicada", "POST", f"{BASE_URL}/inventario/equipos", b_eq, r, 409)

    # 05. Valor negativo (400)
    b_neg = {"nombre": "Micrófono Inválido", "tipo": "Audio", "serie": f"{serie}-BAD", "valorReposicion": -1000}
    r = s.post(f"{BASE_URL}/inventario/equipos", json=b_neg)
    renderizar_captura_individual(5, "Rechazar_Valor_Negativo", "POST", f"{BASE_URL}/inventario/equipos", b_neg, r, 400)

    # 06. Crear Kit (RF7)
    b_kit = {"nombre": f"Kit Estadio {ts}", "descripcion": "Cobertura multicámara"}
    r = s.post(f"{BASE_URL}/inventario/kits", json=b_kit)
    renderizar_captura_individual(6, "Crear_Kit_Logico_RF7", "POST", f"{BASE_URL}/inventario/kits", b_kit, r, 201)
    kit_id = r.json().get("id", 1)

    # 07. Listar Kits
    r = s.get(f"{BASE_URL}/inventario/kits")
    renderizar_captura_individual(7, "Listar_Kits_Con_Equipos", "GET", f"{BASE_URL}/inventario/kits", None, r, 200)

    # 08. Vincular equipo a kit (RF7)
    b_vinc = {"kitId": kit_id}
    r = s.patch(f"{BASE_URL}/inventario/equipos/{eq_id}/kit", json=b_vinc)
    renderizar_captura_individual(8, "Vincular_Equipo_A_Kit_RF7", "PATCH", f"{BASE_URL}/inventario/equipos/{eq_id}/kit", b_vinc, r, 200)

    # 09. Autorizar salida excepcional (RF7)
    b_aut = {"eventoId": str(evento_id), "responsabilidadConfirmada": True}
    r = s.post(f"{BASE_URL}/inventario/kits/{kit_id}/autorizar-salida", json=b_aut)
    renderizar_captura_individual(9, "Autorizar_Salida_Excepcional_RF7", "POST", f"{BASE_URL}/inventario/kits/{kit_id}/autorizar-salida", b_aut, r, 201)

    # 10. Logs de autorización (RF7)
    r = s.get(f"{BASE_URL}/inventario/logs-autorizacion")
    renderizar_captura_individual(10, "Consultar_Logs_Autorizacion", "GET", f"{BASE_URL}/inventario/logs-autorizacion", None, r, 200)

    # 11. Desvincular equipo del kit
    b_desv = {"kitId": None}
    r = s.patch(f"{BASE_URL}/inventario/equipos/{eq_id}/kit", json=b_desv)
    renderizar_captura_individual(11, "Desvincular_Equipo_De_Kit", "PATCH", f"{BASE_URL}/inventario/equipos/{eq_id}/kit", b_desv, r, 200)

    # 12. Reportar merma Dañado (RF13)
    b_est = {"estado": "Dañado"}
    r = s.patch(f"{BASE_URL}/inventario/equipos/{eq_id}/estado", json=b_est)
    renderizar_captura_individual(12, "Reportar_Equipo_Danado_RF13", "PATCH", f"{BASE_URL}/inventario/equipos/{eq_id}/estado", b_est, r, 200)

    # 13. Consultar mermas activas (RF13)
    r = s.get(f"{BASE_URL}/inventario/mermas")
    renderizar_captura_individual(13, "Listar_Mermas_Activas_RF13", "GET", f"{BASE_URL}/inventario/mermas", None, r, 200)

    # 14. Cerrar auditoría de mermas (RF13)
    r = s.post(f"{BASE_URL}/inventario/mermas/auditoria", json={})
    renderizar_captura_individual(14, "Cerrar_Auditoria_Mermas_RF13", "POST", f"{BASE_URL}/inventario/mermas/auditoria", {}, r, 200)

    # 15. Historial de auditorías (RF13)
    r = s.get(f"{BASE_URL}/inventario/auditorias-historial")
    renderizar_captura_individual(15, "Historial_Auditorias_RF13", "GET", f"{BASE_URL}/inventario/auditorias-historial", None, r, 200)

    # 16. Eliminar kit de prueba
    r = s.delete(f"{BASE_URL}/inventario/kits/{kit_id}")
    renderizar_captura_individual(16, "Eliminar_Kit_De_Prueba", "DELETE", f"{BASE_URL}/inventario/kits/{kit_id}", None, r, 200)


if __name__ == "__main__":
    ejecutar_todo()
    print(f"\n¡Listo! Revisa las 16 imágenes individuales en la carpeta '{CARPETA_SALIDA}/'.")