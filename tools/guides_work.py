"""Guides FR/EN relus de l’archive Work du 27 novembre 2026."""

PAGES_WORK = [('lire-sauvegarde-signal',
  'en/read-signal-backup',
  'Lire une sauvegarde Signal sur ordinateur',
  'Read a Signal backup on your computer',
  'Identifiez votre archive Signal et ouvrez un dossier local compatible sur ordinateur avec Lanterne.',
  'Identify your Signal archive and open a compatible local backup folder on a computer with Lanterne.',
  '<p>Pour relire une sauvegarde Signal, identifiez d’abord le fichier dont vous disposez. Une '
  'sauvegarde locale récente, un ancien fichier Android et un export de conversations ont des '
  'structures différentes.</p>\n'
  '<h2>Ouvrir une archive compatible</h2>\n'
  '<p>Commencez avec la capture de la sauvegarde fictive ci-dessous. Si votre archive est un dossier '
  'local compatible, sélectionnez le dossier de sauvegarde et saisissez sa clé de récupération dans le '
  'lecteur. Vérifiez ensuite une conversation connue, puis la présence d’un média que vous attendez. Si '
  'le média est absent du dossier source, le lecteur ne peut pas le recréer. Si vous disposez d’un '
  'export de conversations compatible, suivez le parcours prévu pour l’ouvrir.</p>\n'
  '<p>Pour un usage hors ligne, téléchargez la version indiquée sur le site et comparez sa somme de '
  'contrôle. Gardez l’archive et la clé sur votre appareil. Lanterne sert à consulter les données qu’il '
  'peut lire. Pour remettre les échanges dans Signal, suivez les instructions de restauration de '
  'Signal. <a href="/#outil">Démonstration Lanterne</a> · <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Aide '
  'Signal</a></p>\n'
  '<p>Le parcours vérifié utilise un dossier local v2 avec <strong>main</strong> et '
  '<strong>metadata</strong>. Gardez le dossier <strong>files</strong> pour les médias disponibles. Un '
  'dossier structuré en backup.db, attachments et manifest.json n’a pas été qualifié. Les archives '
  'Secure Backups et l’ancien fichier .backup restent à traiter dans Signal.</p>\n'
  '<figure><img src="/assets/guide-lanterne-demo.png" alt="Lecteur sur une sauvegarde locale fictive" '
  'style="width:100%;height:auto" loading="lazy"><figcaption>Lecteur sur une sauvegarde locale '
  'fictive</figcaption></figure>',
  '<p>Start by identifying the file you have. A current on-device folder, an older Android backup file '
  'and a chat history export use different formats.</p>\n'
  '<h2>Open a supported archive</h2>\n'
  '<p>Start with the screenshot of a fictional backup below. For a supported on-device backup, select '
  'the backup folder and enter its recovery key in the viewer. Open a conversation you recognise and '
  'check whether an expected photo or recording is present. The viewer can display media contained in '
  'the source archive. Use the chat export workflow if you already have a supported export file.</p>\n'
  '<p>For offline use, download the release linked from the site and check its published checksum. Keep '
  'your archive and key on your own device. If you want to restore conversations inside Signal, use '
  'Signal’s restoration instructions. <a href="/en/#outil">Lanterne demo</a> · <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Signal '
  'Support</a></p>\n'
  '<p>The verified workflow uses a local v2 folder with <strong>main</strong> and '
  '<strong>metadata</strong>. Keep <strong>files</strong> for available media. Folders with backup.db, '
  'attachments and manifest.json have not been qualified. Use Signal for its Secure Backups and legacy '
  '.backup files.</p>\n'
  '<figure><img src="/assets/guide-lanterne-demo.png" alt="Viewer showing a fictional local backup" '
  'style="width:100%;height:auto" loading="lazy"><figcaption>Viewer showing a fictional local '
  'backup</figcaption></figure>'),
 ('formats-cles-sauvegarde-signal',
  'en/signal-backup-formats-and-keys',
  'Retrouver sa clé Signal et reconnaître son format de sauvegarde',
  'Find your Signal recovery key and identify your backup format',
  'Distinguez clé locale à 64 caractères, phrase Android ancienne, sauvegarde sécurisée et export JSON.',
  'Check which key matches your local Signal backup, older Android file or Signal Secure Backup.',
  '<p>Commencez par les réglages de sauvegarde sur l’appareil d’origine. La clé doit correspondre au '
  'type de sauvegarde que vous avez créé. Un code PIN Signal et un code d’inscription répondent à '
  'd’autres usages.</p>\n'
  '<h2>Quel fichier avez-vous ?</h2>\n'
  '<table><thead><tr><th scope="col">Fichier ou service</th><th scope="col">À '
  'vérifier</th></tr></thead><tbody><tr><td>Dossier local récent avec des éléments main et '
  'metadata</td><td>Structure v2 vérifiée sur données fictives et vecteurs documentés. Ouvrir avec la '
  'clé correspondante.</td></tr><tr><td>Fichier Android ancien .backup</td><td>Vérifier la phrase '
  'secrète à 30 chiffres et utiliser un lecteur ou une restauration compatible avec l’ancien '
  'format.</td></tr><tr><td>Signal Secure Backups</td><td>Suivre le parcours officiel dans Signal. Une '
  'clé à 64 caractères seule ne donne aucun dossier local à ouvrir.</td></tr><tr><td>Export JSON/JSONL '
  'de conversations</td><td>Traiter ce fichier comme une copie potentiellement lisible en clair. '
  'Vérifier son format avant de l’ouvrir.</td></tr></tbody></table>\n'
  '<p>Si vous ne retrouvez ni sauvegarde compatible ni clé correspondante, vérifiez d’abord si '
  'l’appareil d’origine affiche toujours les conversations. Conservez tout fichier existant et gardez '
  'les clés hors des tickets d’assistance. <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Aide '
  'Signal</a> · <a '
  'href="https://support.signal.org/hc/en-us/articles/360007059752-Backup-and-Restore-Messages">Ancien '
  'format Android</a></p>\n'
  '<p>Signal documente aussi des dossiers avec backup.db, attachments et manifest.json. Ils restent '
  'hors du périmètre vérifié de Lanterne. Une clé de 64 caractères ne suffit pas pour identifier le '
  'format. <a '
  'href="https://support.signal.org/hc/en-us/articles/10066926526362-Android-On-device-Backups">Sauvegardes '
  'Android actuelles</a></p>',
  '<p>Start in the backup settings on the device that created the archive. A recovery key matches a '
  'specific backup workflow. Your Signal PIN and registration code serve other purposes.</p>\n'
  '<table><thead><tr><th scope="col">File or service</th><th scope="col">What to '
  'check</th></tr></thead><tbody><tr><td>Recent local folder with main and metadata</td><td>Qualified '
  'v2 structure. Use the recovery key for that particular backup.</td></tr><tr><td>Older Android '
  '.backup file</td><td>Look for the 30-digit passphrase and use software that supports that legacy '
  'format.</td></tr><tr><td>Signal Secure Backups</td><td>Follow Signal’s restore workflow. A '
  '64-character key by itself does not provide a local folder.</td></tr><tr><td>Plain chat '
  'export</td><td>Handle it as readable data and confirm the input format in your '
  'viewer.</td></tr></tbody></table>\n'
  '<p>If the key or the files are missing, first check whether the original device can still open the '
  'chats. Preserve the files you have and keep keys out of support tickets. <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Signal '
  'backup options</a> · <a '
  'href="https://support.signal.org/hc/en-us/articles/360007059752-Backup-and-Restore-Messages">Legacy '
  'Android help</a></p>\n'
  '<p>Signal also documents folders with backup.db, attachments and manifest.json. Those folders are '
  'outside Lanterne’s verified compatibility. A 64-character key alone cannot identify the format. <a '
  'href="https://support.signal.org/hc/en-us/articles/10066926526362-Android-On-device-Backups">Current '
  'Android backup documentation</a></p>'),
 ('restauration-signal-echouee',
  'en/signal-restore-failed',
  'Que faire si la restauration d’une sauvegarde Signal échoue ?',
  'What to do when a Signal backup will not restore',
  'Identifiez le type de sauvegarde et la cause probable d’un échec de restauration. Préservez les '
  'fichiers encore disponibles.',
  'Identify the backup type, preserve your files and choose the suitable restore or read-only workflow.',
  '<p>Si Signal refuse votre sauvegarde, conservez les fichiers d’origine avant de refaire la '
  'manipulation. Notez la version de Signal et le message exact, sans révéler la clé. Vérifiez que le '
  'fichier ou dossier est entièrement copié et que vous suivez la procédure de la bonne '
  'plateforme.</p>\n'
  '<h2>Choisir entre restaurer et relire</h2>\n'
  '<p>Si votre but est de retrouver l’historique dans Signal, suivez l’aide officielle. La '
  'compatibilité varie selon famille de sauvegarde et destination. Si vous souhaitez seulement relire '
  'des échanges, une archive locale prise en charge peut être ouverte sur ordinateur avec Lanterne. Une '
  'archive chiffrée exige la clé correspondante et les fichiers nécessaires. Les médias absents de '
  'l’archive ne peuvent pas être récupérés par le lecteur.</p>\n'
  '<p>Si l’appareil d’origine affiche encore l’historique, examinez ses options d’export local ou de '
  'sauvegarde avant de le réinitialiser. <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Aide '
  'Signal</a> · <a href="/#outil">Lanterne</a></p>\n'
  '<p>Dans Lanterne, un essai fictif sans metadata échoue, et un fichier .backup seul ne correspond pas '
  'au dossier v2. Après une erreur, vérifiez la liste de vos fichiers et le type de sauvegarde. Dans le '
  'diagnostic, partagez seulement les compteurs et codes de l’outil.</p>',
  '<p>Keep a copy of the original backup before retrying. Write down the Signal version and the exact '
  'error without sharing your key. Confirm that the backup finished copying and that the guide matches '
  'your operating system and backup format.</p>\n'
  '<h2>Restore or read</h2>\n'
  '<p>Follow Signal’s official instructions if you want to put chats back into the app. If you simply '
  'need to read messages, Lanterne can open supported local archives on a computer. An encrypted '
  'archive still needs the matching key and the required files. Media unavailable in the source will '
  'not appear in the viewer.</p>\n'
  '<p>If chats are still visible on the original device, check its built-in export and backup options '
  'before resetting it. <a '
  'href="https://support.signal.org/hc/en-us/articles/10074659364122-Backups-and-Device-Transfers-on-Signal">Signal '
  'Support</a> · <a href="/en/#outil">Lanterne</a></p>\n'
  '<p>In the fictional Lanterne test, a missing metadata file fails, and a .backup file on its own does '
  'not match the v2 folder. After an error, check the filenames and backup family. Share only '
  'diagnostic counters or codes.</p>'),
 ('lire-export-signal-jsonl',
  'en/read-signal-jsonl-export',
  'Comment ouvrir un export de conversations Signal en JSON ou JSONL',
  'Open a Signal chat export in JSON or JSONL',
  'Relisez un export Signal compatible sur ordinateur et protégez la copie de vos conversations.',
  'Read a compatible Signal chat export on your computer and protect the resulting copy.',
  '<p>Lanterne lit à titre expérimental un fichier en clair nommé <strong>main.jsonl</strong>, '
  'structuré en trames du format de prise en charge. Il faut déjà disposer de ce fichier. La présence '
  'd’une commande d’export dépend de la version et du contexte Signal. Les fichiers JSON génériques et '
  'un JSONL de structure différente sortent de ce parcours.</p>\n'
  '<h2>Relire la copie</h2>\n'
  '<p>Faites une copie de travail. Si le fichier est compatible avec Lanterne, sélectionnez le fichier '
  'main.jsonl sans remplir le champ de clé et comparez une conversation, ses dates et ses médias à ce '
  'que vous voyez dans Signal. Pour un export JSONL, chaque ligne peut porter un élément structuré. Le '
  'lecteur vous évite de parcourir toutes les lignes à la main.</p>\n'
  '<p>Un export en clair mérite un dossier protégé. Avant de partager un extrait, vérifiez le contenu '
  'et les pièces jointes qu’il révèle. Signal fournit des parcours distincts pour remettre un '
  'historique dans l’application. <a href="/#outil">Lanterne</a> · <a '
  'href="https://aboutsignal.com/news/exporting-signal-chats-in-json-format/">Présentation de l’export '
  'Signal</a></p>\n'
  '<figure><img src="/assets/guide-lanterne-jsonl.png" alt="Lecture d’un main.jsonl fictif" '
  'style="width:100%;height:auto" loading="lazy"><figcaption>Lecture d’un main.jsonl '
  'fictif</figcaption></figure>',
  '<p>Lanterne experimentally reads a plaintext file named <strong>main.jsonl</strong> containing the '
  'expected backup frames. You need an existing compatible file. The availability of any export option '
  'depends on the Signal release and environment. A generic JSON document or unrelated JSONL schema is '
  'outside this workflow.</p>\n'
  '<h2>Read the exported copy</h2>\n'
  '<p>Make a working copy first. If the file is supported by Lanterne, select main.jsonl and leave the '
  'key field empty and compare one conversation, its dates and attachments with Signal. A JSONL file '
  'can contain one structured record per line. A viewer makes it easier to browse the data without '
  'manually stepping through the file.</p>\n'
  '<p>Store a plaintext export in a protected location. Review messages and attachments before sharing '
  'any extract. To put an existing history back into Signal, use Signal’s backup and restore workflows. '
  '<a href="/en/#outil">Lanterne</a> · <a '
  'href="https://aboutsignal.com/news/exporting-signal-chats-in-json-format/">Signal chat export '
  'overview</a></p>\n'
  '<figure><img src="/assets/guide-lanterne-jsonl.png" alt="Reading a fictional main.jsonl" '
  'style="width:100%;height:auto" loading="lazy"><figcaption>Reading a fictional '
  'main.jsonl</figcaption></figure>')]

DEMO_JSONL = {'Open a Signal chat export in JSON or JSONL': '<p><a href="/assets/exemple-jsonl/main.jsonl" download>Download the fictional main.jsonl</a>. In the reader, choose this file and leave the key empty.</p>', 'Comment ouvrir un export de conversations Signal en JSON ou JSONL': '<p><a href="/assets/exemple-jsonl/main.jsonl" download>Télécharger le main.jsonl fictif</a>. Choisissez ce fichier dans le lecteur et laissez la clé vide.</p>'}
