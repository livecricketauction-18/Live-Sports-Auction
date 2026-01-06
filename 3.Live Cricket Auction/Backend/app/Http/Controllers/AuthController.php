<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use App\Models\User;
use App\Mail\OtpMail;

class AuthController extends Controller
{
    /* ================= REGISTER (NO OTP) ================= */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users,email',
            'phone'    => 'required|string|max:20',
            'city'     => 'nullable|string|max:100',
            'password' => 'required|min:6',
        ]);

        $user = User::create([
            'name'     => $validated['name'],
            'email'    => $validated['email'],
            'phone'    => $validated['phone'],
            'city'     => $validated['city'] ?? null,
            'password' => Hash::make($validated['password']),
            'plan'     => 'bronze',
            'role'     => 'user',
        ]);

        return response()->json([
            'token' => $user->createToken('auth_token')->plainTextToken,
            'user'  => $user
        ]);
    }

    /* ================= LOGIN ================= */
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required'
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['message' => 'Invalid email or password'], 401);
        }

        return response()->json([
            'token' => $user->createToken('auth_token')->plainTextToken,
            'user'  => $user
        ]);
    }

    /* ================= PROFILE ================= */
    public function profile(Request $request)
    {
        return response()->json($request->user());
    }

    /* ================= LOGOUT ================= */
    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();
        return response()->json(['message' => 'Logged out']);
    }

    /* ================= UPDATE PROFILE ================= */
    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'name'         => 'required|string|max:255',
            'email'        => 'required|email|unique:users,email,' . $request->user()->id,
            'phone'        => 'required|string|max:20',
            'city'         => 'nullable|string|max:100',
            'password'     => 'nullable|min:6|confirmed',
            'old_password' => 'required_with:password',
        ]);

        $user = $request->user();

        if (!empty($validated['password'])) {
            if (!Hash::check($validated['old_password'], $user->password)) {
                return response()->json(['message' => 'Old password is incorrect'], 400);
            }
            $user->password = Hash::make($validated['password']);
        }

        $user->update([
            'name'  => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'city'  => $validated['city'] ?? $user->city,
        ]);

        return response()->json([
            'message' => 'Profile updated successfully',
            'user'    => $user
        ]);
    }

    /* ================= FORGOT PASSWORD (OTP) ================= */
    public function sendOtp(Request $request)
    {
        $request->validate(['email' => 'required|email']);
        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json(['message' => 'Email not registered'], 404);
        }

        $otp = rand(100000, 999999);
        Cache::put('otp_' . $request->email, $otp, now()->addMinutes(5));

        Mail::to($request->email)->send(new OtpMail($otp));

        Log::info("OTP for {$request->email}: $otp");

        return response()->json(['message' => 'OTP sent']);
    }

    public function verifyOtp(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'otp'   => 'required'
        ]);

        if (Cache::get('otp_' . $request->email) == $request->otp) {
            return response()->json(['message' => 'OTP verified']);
        }

        return response()->json(['message' => 'Invalid OTP'], 400);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required|min:6'
        ]);

        if (!Cache::has('otp_' . $request->email)) {
            return response()->json(['message' => 'OTP verification required'], 403);
        }

        $user = User::where('email', $request->email)->first();
        $user->password = Hash::make($request->password);
        $user->save();

        Cache::forget('otp_' . $request->email);

        return response()->json(['message' => 'Password reset successful']);
    }
}