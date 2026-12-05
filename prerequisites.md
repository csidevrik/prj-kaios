# KaiOS Development Lab — Prerequisites

Guía para replicar un entorno de desarrollo completo para KaiOS desde cero.
Escrita con base en el Nokia 6300 4G como dispositivo de referencia (KaiOS 2.5.4).

---

## Tabla de contenidos

1. [Dispositivos soportados](#1-dispositivos-soportados)
2. [Versiones de KaiOS y sus diferencias](#2-versiones-de-kaios-y-sus-diferencias)
3. [Requisitos de software](#3-requisitos-de-software)
4. [Configurar ADB en Linux](#4-configurar-adb-en-linux)
5. [Activar modo desarrollador en el dispositivo](#5-activar-modo-desarrollador-en-el-dispositivo)
6. [Conectar el dispositivo vía ADB](#6-conectar-el-dispositivo-vía-adb)
7. [Instalar y configurar Firefox WebIDE](#7-instalar-y-configurar-firefox-webide)
8. [Instalar una app en el dispositivo](#8-instalar-una-app-en-el-dispositivo)
9. [Estructura de una app KaiOS](#9-estructura-de-una-app-kaios)
10. [Herramientas adicionales](#10-herramientas-adicionales)
11. [Reconexión rápida del lab](#11-reconexión-rápida-del-lab)
12. [Referencias](#12-referencias)

---

## 1. Dispositivos soportados

KaiOS corre en teléfonos con teclado físico (feature phones). Para desarrollo se necesita un dispositivo con **DevTools habilitado**.

| Dispositivo | KaiOS | DevTools | Notas |
|---|---|---|---|
| Nokia 8110 4G | **2.5.4** | ✅ Nativo | Dispositivo de referencia de este lab |
| Nokia 3310 4G | 2.5 | ✅ Nativo | |
| Alcatel 3088 | 2.5 | ✅ Nativo | |
| Nokia 2780 Flip | 3.1 | ⚠️ Solo con exploit | Requiere JScalated (ver sección de exploits) |
| Dispositivos KaiOS 3.x en general | 3.x | ❌ Sin soporte oficial | A enero 2024 no hay dispositivos 3.x con DevTools oficiales |

> **Recomendación para comenzar:** Nokia 8110 4G. Tiene DevTools nativos, es el dispositivo más documentado por la comunidad, y corre KaiOS 2.5 que tiene más apps y mejor soporte de herramientas.

---

## 2. Versiones de KaiOS y sus diferencias

Elegir bien la versión afecta directamente qué herramientas usar.

| Característica | KaiOS 2.5 | KaiOS 3.x |
|---|---|---|
| Motor del navegador | Gecko (Firefox OS) | Gecko actualizado |
| Herramienta de debug | Firefox 59 / Waterfox Classic + WebIDE | Firefox 84 + Remote Debugger |
| Instalación de apps | WebIDE | `appscmd` CLI |
| DevTools en dispositivos reales | ✅ Disponible | ❌ No oficial (requiere exploit) |
| APIs del sistema | WebAPI directas | Migradas a `api-daemon` |
| Número de apps en KaiStore (ene 2024) | ~1,440 | ~520 |

> KaiOS 3.0 rompió compatibilidad con 2.5: cambió la estructura de apps, los permisos y migró APIs al `api-daemon`. Migrar una app de 2.5 a 3.x requiere refactoring significativo.

---

## 3. Requisitos de software

### Obligatorios

| Software | Versión | Para qué | Descarga |
|---|---|---|---|
| **ADB** (Android Debug Bridge) | Cualquier versión reciente | Comunicación USB con el dispositivo | [SDK Platform Tools](https://developer.android.com/studio/releases/platform-tools) |
| **Firefox** | **59** (KaiOS 2.5) / **84** (KaiOS 3.x) | WebIDE / Remote Debugger | [Mozilla FTP](https://ftp.mozilla.org/pub/firefox/releases/) |
| **Git** | Cualquier versión | Control de versiones | `apt install git` |
| **Node.js** | LTS (18+) | Tooling, build de apps | [nodejs.org](https://nodejs.org) |

### Opcionales pero recomendados

| Software | Para qué |
|---|---|
| **Waterfox Classic** | Alternativa a Firefox 59 en sistemas modernos (macOS Ventura+, Linux reciente) |
| **appscmd** | CLI para instalar/desinstalar apps en KaiOS 3.x sin necesidad de WebIDE |
| **npm** o **Yarn** | Gestión de dependencias para apps más complejas |
| **VS Code** / Vim / Sublime | Editor de código (cualquiera sirve, las apps son HTML+CSS+JS) |

> **Nota sobre Firefox:** Firefox 59 es la versión que incluye WebIDE completo para KaiOS 2.5. Versiones posteriores eliminaron WebIDE. En sistemas modernos de Linux o macOS Ventura, Firefox 59 puede tener problemas; en ese caso usar **Waterfox Classic** como reemplazo directo.
>
> Fuente: [kaios.dev — Developing for KaiOS on Mac](https://kaios.dev/2023/02/developing-for-kaios-on-mac/)

---

## 4. Configurar ADB en Linux

### 4.1 Instalar ADB

**Opción A — SDK Platform Tools (recomendado, versión más reciente):**

```bash
# Descargar desde https://developer.android.com/studio/releases/platform-tools
# Descomprimir en un directorio de tu elección, por ejemplo ~/tools/
unzip platform-tools-latest-linux.zip -d ~/tools/

# Agregar al PATH (añadir al ~/.zshrc o ~/.bashrc)
export PATH="$HOME/tools/platform-tools:$PATH"
```

**Opción B — Paquete del sistema (Fedora/Debian/Ubuntu):**

```bash
# Fedora
sudo dnf install android-tools

# Debian / Ubuntu
sudo apt install android-tools-adb android-tools-fastboot
```

### 4.2 Regla udev para el dispositivo

Linux requiere una regla udev para que ADB tenga acceso al USB sin ser root.

Primero identificar el Vendor ID del dispositivo:

```bash
lsusb
# Ejemplo de salida:
# Bus 001 Device 007: ID 05c6:9092 Qualcomm, Inc. Nokia 8110 4G
#                        ^^^^
#                        Vendor ID
```

| Dispositivo | Vendor ID |
|---|---|
| Nokia 8110 4G | `05c6` (Qualcomm) |
| Nokia 3310 4G | `05c6` (Qualcomm) |
| Alcatel | `1bbb` |

Crear la regla (reemplazar `05c6` con el Vendor ID que obtuviste):

```bash
echo 'SUBSYSTEM=="usb", ATTR{idVendor}=="05c6", MODE="0666", GROUP="plugdev"' \
  | sudo tee /etc/udev/rules.d/51-android.rules

sudo chmod a+r /etc/udev/rules.d/51-android.rules
sudo udevadm control --reload-rules
sudo udevadm trigger
```

Registrar el Vendor ID en ADB:

```bash
mkdir -p ~/.android
echo "0x05c6" >> ~/.android/adb_usb.ini
```

Reiniciar el servidor ADB:

```bash
adb kill-server && adb start-server
```

---

## 5. Activar modo desarrollador en el dispositivo

### Nokia 8110 4G (KaiOS 2.5)

1. `Configuración` → `Dispositivo` → `Información del dispositivo`
2. Navegar hasta **Número de compilación** y presionarlo **5 veces seguidas**
3. Aparece el mensaje "¡Ya eres desarrollador!"
4. Volver a `Configuración` → `Dispositivo` → `Desarrollador`
5. Activar **Debugger** → seleccionar **"ADB and DevTools"**

> En algunos dispositivos la ruta puede ser ligeramente distinta. El texto exacto varía según el idioma configurado.

---

## 6. Conectar el dispositivo vía ADB

Con el modo desarrollador activado y la regla udev configurada:

```bash
# Desconectar y volver a conectar el USB físicamente, luego:
adb devices
# Debe mostrar el dispositivo con status "device" o "unauthorized"
# Si aparece "unauthorized", confirmar la autorización en la pantalla del teléfono
```

Establecer el túnel de debug:

```bash
adb root
adb forward tcp:6000 localfilesystem:/data/local/debugger-socket
```

> `adb root` puede fallar en algunos dispositivos. Si falla, omitirlo e intentar directamente con `adb forward`.

Verificar que el túnel quedó activo:

```bash
adb forward --list
# Debe mostrar: <serial> tcp:6000 localfilesystem:/data/local/debugger-socket
```

---

## 7. Instalar y configurar Firefox WebIDE

### KaiOS 2.5

1. Descargar **Firefox 59** desde [Mozilla FTP](https://ftp.mozilla.org/pub/firefox/releases/59.0/) (o Waterfox Classic como alternativa)

2. En Linux, descomprimir e instalar aparte del Firefox del sistema:

```bash
tar jxvf firefox-59.0.tar.bz2 -C ~/tools/
# Ejecutar con: ~/tools/firefox/firefox
```

3. Desactivar actualizaciones automáticas: `Menú` → `Preferencias` → `General` → desmarcar actualizaciones

4. Abrir WebIDE: `Herramientas` → `Desarrollador web` → `WebIDE` (o `Shift+F8`)

5. Con el túnel ADB activo (paso 6), en WebIDE:
   - Click en **"Runtime remoto"** (panel derecho)
   - Dejar el puerto por defecto (`localhost:6000`)
   - Click en **OK**
   - Si aparece un warning sobre versión de runtime incompatible, ignorarlo

6. El dispositivo debería aparecer conectado. Las apps del sistema y las apps del usuario se listan en el panel izquierdo.

### KaiOS 3.x

1. Descargar **Firefox 84** desde [Mozilla FTP](https://ftp.mozilla.org/pub/firefox/releases/84.0/)

2. Instalar la extensión de DevTools de KaiOS: [kaiostech/kaios-devtool-extension](https://github.com/kaiostech/kaios-devtool-extension)

3. Usar `appscmd` para instalar apps (ver sección siguiente)

---

## 8. Instalar una app en el dispositivo

### KaiOS 2.5 — vía WebIDE

Con el dispositivo conectado en WebIDE:

1. Click en **"Abrir app empaquetada"** (panel izquierdo)
2. Seleccionar la carpeta raíz del proyecto (debe contener `manifest.webapp`)
3. Click en el botón **▶ Instalar y ejecutar** (centro superior)
4. La app se instala y lanza automáticamente en el dispositivo

### KaiOS 3.x — vía appscmd

```bash
# Descargar appscmd desde https://github.com/nicowillis/appscmd
# Renombrar el binario según el SO:
mv appscmd-x86_64-unknown-linux-gnu appscmd
chmod +x appscmd

# Con el túnel ADB activo:
adb root && adb forward tcp:6000 localfilesystem:/data/local/debugger-socket

# Listar apps instaladas
./appscmd list

# Instalar app (pasar la carpeta del proyecto)
./appscmd install /ruta/a/tu/app/

# Desinstalar
./appscmd uninstall nombre-de-la-app
```

---

## 9. Estructura de una app KaiOS

Las apps de KaiOS son **web apps empaquetadas**: HTML + CSS + JavaScript comprimidos en un ZIP, con un archivo `manifest.webapp` en la raíz.

### Estructura mínima de proyecto

```
mi-app/
├── manifest.webapp     # Descriptor de la app (obligatorio)
├── index.html          # Punto de entrada
├── style.css
├── app.js
└── icons/
    ├── ic_miapp_56.png   # 56×56 px (obligatorio)
    └── ic_miapp_112.png  # 112×112 px (recomendado)
```

### manifest.webapp mínimo

```json
{
  "version": "1.0.0",
  "name": "Mi App",
  "description": "Descripción breve de la app",
  "launch_path": "/index.html",
  "icons": {
    "56": "/icons/ic_miapp_56.png",
    "112": "/icons/ic_miapp_112.png"
  },
  "developer": {
    "name": "Tu Nombre",
    "url": "https://tudominio.com"
  },
  "default_locale": "es-US",
  "type": "web"
}
```

### Consideraciones de hardware

| Restricción | Valor típico |
|---|---|
| Resolución de pantalla | 240×320 px (QVGA portrait) |
| Navegación | Teclado físico (D-pad + teclas numéricas), sin pantalla táctil en muchos modelos |
| RAM | 256 MB – 512 MB |
| Almacenamiento | 4 GB – 8 GB |
| Red | 4G/LTE, sin WiFi en modelos básicos |

> Las apps deben estar optimizadas para **navegación por teclado**: foco visible, soporte de teclas de dirección, `Enter` como acción principal. No asumir eventos de touch.

---

## 10. Herramientas adicionales

### Simulador (sin dispositivo físico)

KaiOS ofrece un simulador basado en Gecko para probar apps sin hardware real. Útil para desarrollo inicial, pero **no emula APIs de hardware** (cámara, telefonía, sensores).

- Descarga: [developer.kaiostech.com — Simulator](https://developer.kaiostech.com/docs/getting-started/env-setup/simulator/)

### appscmd

CLI oficial para KaiOS 3.x. Reemplaza WebIDE para la instalación de apps.

- Repositorio: [github.com/nicowillis/appscmd](https://github.com/nicowillis/appscmd)

### kaios-devtool-extension

Extensión de Firefox que habilita el Remote Debugger para KaiOS 3.x.

- Repositorio: [github.com/kaiostech/kaios-devtool-extension](https://github.com/kaiostech/kaios-devtool-extension)

### Waterfox Classic

Alternativa a Firefox 59 para sistemas donde este ya no arranca (macOS Ventura+, distribuciones Linux recientes). Incluye WebIDE y soporte de extensiones legacy.

- Descarga: [waterfox.net](https://www.waterfox.net/download/waterfox-classic/)

---

## 11. Reconexión rápida del lab

El developer mode del Nokia 6300 4G se desactiva solo cuando el teléfono se bloquea o reinicia. Cada vez que quieras desarrollar hay que repetir estos pasos.

### Pasos manuales

**En el teléfono** — marcar desde la pantalla de inicio (no el dialer):
```
*#*#33284#*#*
```
Debe aparecer el ícono de bug 🐛 en la barra de estado.

**En la terminal:**
```bash
kaios-connect
```

**En WebIDE:** click en **Remote Runtime** → OK.

### Alias `kaios-connect`

Agrega esto a tu `~/.zshrc`:

```bash
alias kaios-connect='adb kill-server && adb start-server && adb forward tcp:6000 localfilesystem:/data/local/debugger-socket && echo "✓ tunnel active" && adb devices'
```

Recarga el shell:
```bash
source ~/.zshrc
```

A partir de ahí, cada sesión de desarrollo empieza con:
```
*#*#33284#*#*   ← en el teléfono
kaios-connect   ← en la terminal
```

### Por qué se desconecta

El developer mode se apaga solo para proteger el dispositivo. No hay forma de hacerlo persistente sin root. El código `*#*#33284#*#*` funciona como toggle: lo activa si está apagado, lo apaga si está encendido.

---

## 12. Referencias

- [KaiOS Developer Portal — OS Environment Setup](https://developer.kaiostech.com/docs/getting-started/env-setup/os-env-setup/)
- [KaiOS Developer Portal — Development Environment](https://developer.kaiostech.com/docs/getting-started/env-setup/development-env/)
- [KaiOS Developer Portal — Manifest](https://developer.kaiostech.com/docs/getting-started/main-concepts/manifest/)
- [KaiOS Developer Portal — KaiOS 4.0 Setup](https://developer.kaiostech.com/docs/sfp-4.0/getting-started/env-setup/os-env-setup/)
- [kaios.dev — Developing for KaiOS on Mac](https://kaios.dev/2023/02/developing-for-kaios-on-mac/)
- [kaios.dev — What's missing from KaiOS development? (2024)](https://kaios.dev/2024/01/whats-missing-from-kaios-development/)
- [BananaHackers — Install OmniSD](https://sites.google.com/view/bananahackers/install-omnisd)
