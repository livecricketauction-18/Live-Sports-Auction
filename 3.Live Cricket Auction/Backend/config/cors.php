<?php

return [
    'paths' => [
        'api/*',
        'sanctum/csrf-cookie',
        // if later you add web routes:
        'login',
        'register',
        'logout',
    ],

    'allowed_methods' => ['*'],

    // In production you might want to restrict this:
    'allowed_origins' => [
        'https://live-cricket-auction-frontend.up.railway.app',
        'http://localhost:3000',
        'http://localhost:5173',
    ],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,
];

