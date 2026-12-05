<?php
// Copia este archivo como config.php y completa los datos (hPanel → Bases de datos → MySQL).
return [
    'dsn'     => 'mysql:host=localhost;dbname=NOMBRE_DE_LA_BASE;charset=utf8mb4',
    'user'    => 'USUARIO_DE_LA_BASE',
    'pass'    => 'CLAVE_DE_LA_BASE',
    // Clave compartida con la app (config.json). Mínimo 8 caracteres, invéntala larga.
    'api_key' => 'CAMBIA-ESTA-CLAVE-LARGA',
];
