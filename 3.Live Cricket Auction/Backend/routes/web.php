<?php

use Illuminate\Support\Facades\Mail;

Route::get('/_debug-send-mail', function() {
    try {
        Mail::raw('Test email body', function($m) {
            $m->to('your-personal-email@example.com')->subject('Debug Mail Test');
        });
        return response('Mail sent (no exception thrown)', 200);
    } catch (\Throwable $e) {
        \Log::error('MAIL DEBUG ERROR: ' . $e->getMessage());
        return response('Mail error: ' . $e->getMessage(), 500);
    }
});
