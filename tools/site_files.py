"""Liste unique des fichiers publics : sert au zip hors ligne, au déploiement et aux tests."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# New public files must be added by path so a directory cannot publish private input.
FILES = (
    '404.html',
    'LICENSE',
    'assets/app.js',
    'assets/backup.js',
    'assets/fonts/OFL.txt',
    'assets/fonts/bricolage.woff2',
    'assets/exemple-jsonl/main.jsonl',
    'assets/guide-lanterne-demo.png',
    'assets/guide-lanterne-jsonl.png',
    'assets/icon.svg',
    'assets/lang.js',
    'assets/og.png',
    'assets/style.css',
    'confidentialite/index.html',
    'en/index.html',
    'en/privacy/index.html',
    'en/read-signal-backup/index.html',
    'en/signal-backup-android/index.html',
    'en/signal-backup-desktop/index.html',
    'en/signal-backup-iphone/index.html',
    'en/signal-restore-failed/index.html',
    'en/signal-backup-formats-and-keys/index.html',
    'en/read-signal-jsonl-export/index.html',
    'formats-cles-sauvegarde-signal/index.html',
    'lire-export-signal-jsonl/index.html',
    'index.html',
    'lire-sauvegarde-signal/index.html',
    'manifest.webmanifest',
    'restauration-signal-echouee/index.html',
    'robots.txt',
    'sauvegarde-signal-android/index.html',
    'sauvegarde-signal-desktop/index.html',
    'sauvegarde-signal-iphone/index.html',
    'sitemap.xml',
    'sw.js',
)


def public_files():
    return list(FILES)


def version():
    with open(os.path.join(ROOT, "VERSION"), encoding="utf-8") as f:
        return f.read().strip()
