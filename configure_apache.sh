#!/bin/bash

# Ten skrypt konfiguruje wirtualny host Apache dla aplikacji LMS
# i restartuje serwer, aby zastosować zmiany.
# Uruchom go za pomocą polecenia: sudo bash configure_apache.sh

# Definicja nazwy pliku konfiguracyjnego
CONFIG_FILE="/etc/apache2/sites-available/lms.kobas.pl.conf"

echo "-> Tworzenie pliku konfiguracyjnego w $CONFIG_FILE..."

# Użycie cat z EOF do bezpiecznego utworzenia pliku konfiguracyjnego
cat <<EOF > $CONFIG_FILE
<VirtualHost *:80>
    ServerName lms.kobas.pl
    DocumentRoot /var/www/html/lms/lms

    <Directory /var/www/html/lms/lms>
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
        RewriteEngine On
        RewriteCond %{HTTP:Authorization} .
        RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
    </Directory>
</VirtualHost>
EOF

# Sprawdzenie, czy plik został utworzony
if [ -f "$CONFIG_FILE" ]; then
    echo "-> Plik konfiguracyjny został pomyślnie utworzony."
else
    echo "-> BŁĄD: Nie udało się utworzyć pliku konfiguracyjnego. Przerwanie."
    exit 1
fi

echo "-> Restartowanie serwera Apache..."
systemctl restart apache2

# Sprawdzenie statusu Apache po restarcie
if systemctl is-active --quiet apache2; then
    echo "-> Serwer Apache został pomyślnie zrestartowany."
    echo "-> Konfiguracja zakończona."
else
    echo "-> BŁĄD: Serwer Apache nie mógł zostać zrestartowany. Sprawdź status za pomocą 'sudo systemctl status apache2' lub logi błędów."
    exit 1
fi
