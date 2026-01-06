<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CustomCors
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next)
    {
        // Allowed origins (add/remove as needed)
        $allowed = [
            'https://live-cricket-auction-frontend.up.railway.app',
            'http://localhost:3000',
            'http://localhost:5173',
        ];

        $origin = $request->headers->get('Origin');

        // If it's a preflight request, respond immediately with the CORS headers
        if ($request->getMethod() === 'OPTIONS') {
            $headers = [
                'Access-Control-Allow-Origin'      => in_array($origin, $allowed) ? $origin : '*',
                'Access-Control-Allow-Methods'     => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
                'Access-Control-Allow-Headers'     => 'Content-Type, Authorization, X-Requested-With, Accept',
                'Access-Control-Allow-Credentials' => 'true',
            ];
            return response('', 200)->withHeaders($headers);
        }

        // For normal requests, pass to next and then add headers on the response
        $response = $next($request);

        $response->headers->set('Access-Control-Allow-Origin', in_array($origin, $allowed) ? $origin : '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
        $response->headers->set('Access-Control-Allow-Credentials', 'true');

        return $response;
    }
}

