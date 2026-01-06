<?php
// app/Http/Controllers/AuctionController.php

namespace App\Http\Controllers;

use App\Models\Player;
use Illuminate\Http\Request;
use App\Models\Auction;
use Illuminate\Support\Str;
use CloudinaryLabs\CloudinaryLaravel\Facades\Cloudinary;

class AuctionController extends Controller
{

protected function uploadToCloudinary($file, $folder = 'auction_logos')
{
    try {
        $path = $file->getRealPath();
        \Log::info('Uploading file to Cloudinary (SDK), path: ' . $path . ' originalName: ' . $file->getClientOriginalName());

        // Use the official Cloudinary v2 SDK via Cloudinary\Cloudinary
        // It will read CLOUDINARY_URL from env automatically.
        $cloudinary = new \Cloudinary\Cloudinary();

        // uploadApi()->upload returns an associative array (or ArrayObject) with secure_url & public_id
        $result = $cloudinary->uploadApi()->upload($path, [
            'folder' => $folder,
            'use_filename' => true,
            'unique_filename' => true,
            'overwrite' => false,
        ]);

        \Log::info('Cloudinary SDK upload result (raw): ' . print_r($result, true));

        // result is often an ArrayObject; cast to array if needed
        if (is_object($result)) {
            // If it's an ArrayObject-like, try to get array representation
            if (method_exists($result, 'getArrayCopy')) {
                $result = $result->getArrayCopy();
            } elseif (method_exists($result, 'toArray')) {
                $result = $result->toArray();
            } else {
                $result = (array) $result;
            }
        }

        return $result;
    } catch (\Throwable $e) {
        \Log::error('Cloudinary SDK upload exception: ' . $e->getMessage(), [
            'trace' => $e->getTraceAsString()
        ]);
        return null;
    }
}

protected function deleteFromCloudinary($publicId)
{
    if (!$publicId) return;
    try {
        \Log::info('Deleting Cloudinary public_id via SDK: ' . $publicId);
        $cloudinary = new \Cloudinary\Cloudinary();
        // uploadApi()->destroy returns API response array
        $res = $cloudinary->uploadApi()->destroy($publicId, ['invalidate' => true]);
        \Log::info('Cloudinary SDK destroy result: ' . print_r($res, true));
    } catch (\Throwable $e) {
        \Log::error('Cloudinary delete failed (SDK): ' . $e->getMessage(), [
            'public_id' => $publicId,
            'trace' => $e->getTraceAsString()
        ]);
    }
}


    public function store(Request $request)
    {
        // Debug: log incoming files
        \Log::info('NewAuction Request files: ' . print_r($request->allFiles(), true));
        \Log::info('Has file auction_logo? ' . ($request->hasFile('auction_logo') ? 'yes' : 'no'));

        $request->validate([
            'auction_logo' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'auction_name' => 'required|string',
            'auction_season' => 'required|string',
            'auction_date' => 'required|date',
            'auction_time' => 'required|date_format:H:i',
            'points_per_team' => 'required|integer',
            'base_bid' => 'required|integer',
            'bid_increase_by' => 'required|integer',
            'max_players_per_team' => 'required|integer',
            'min_players_per_team' => 'required|integer',
            'sport_type' => 'required|in:cricket,badminton',
        ]);

        // Generate a unique auction code
        $auctionCode = strtoupper(Str::random(8));
        while (Auction::where('auction_code', $auctionCode)->exists()) {
            $auctionCode = strtoupper(Str::random(8));
        }

        $logoUrl = null;
        $logoPublicId = null;

        if ($request->hasFile('auction_logo')) {
            $file = $request->file('auction_logo');
            \Log::info('Received auction_logo file: ' . $file->getClientOriginalName() . ' size: ' . $file->getSize());

            $result = $this->uploadToCloudinary($file, 'auction_logos');

            if (!empty($result['secure_url'])) {
                $logoUrl = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $logoUrl = $result['url'];
            }

            if (!empty($result['public_id'])) {
                $logoPublicId = $result['public_id'];
            }

            \Log::info('After upload, logoUrl: ' . ($logoUrl ?? 'null') . ' public_id: ' . ($logoPublicId ?? 'null'));
        }

        $auction = Auction::create(array_merge($request->except('auction_logo'), [
            'user_id' => auth()->id(),
            'auction_logo' => $logoUrl,
            'auction_logo_public_id' => $logoPublicId,
            'auction_code' => $auctionCode,
            'sport_type' => $request->sport_type,
        ]));

        if ($request->has('amount_available') && $request->amount_available > $auction->points_per_team) {
            return response()->json(['error' => 'Points Available cannot exceed points per team'], 422);
        }

        return response()->json(['message' => 'Auction created successfully!', 'auction' => $auction], 200);
    }

    public function index()
    {
        $auctions = Auction::where('user_id', auth()->id())->get()->map(function ($auction) {
            $hasProgress = Player::where('auction_id', $auction->id)
                ->where(function ($query) {
                    $query->where('is_sold', true)
                        ->orWhereNotNull('sold_price')
                        ->orWhereNotNull('sold_team_id')
                        ->orWhereNotNull('sold_status');
                })->exists();

            $auction->can_continue = $hasProgress;
            return $auction;
        });

        return response()->json(['auctions' => $auctions], 200);
    }

    public function show($id)
    {
        $auction = Auction::findOrFail($id);
        return response()->json(['auction' => $auction], 200);
    }

    public function showByCode($auction_code)
    {
        $auction = Auction::where('auction_code', $auction_code)->first();

        if (!$auction) {
            return response()->json(['message' => 'Auction not found!'], 404);
        }

        return response()->json(['auction' => $auction], 200);
    }

    public function publicAuctions()
    {
        $auctions = Auction::latest()->take(10)->get();
        return response()->json($auctions);
    }

    public function update(Request $request, $id)
    {
        $auction = Auction::findOrFail($id);

        // Debug: log incoming files
        \Log::info('UpdateAuction Request files: ' . print_r($request->allFiles(), true));
        \Log::info('Has file auction_logo on update? ' . ($request->hasFile('auction_logo') ? 'yes' : 'no'));

        $request->validate([
            'auction_name' => 'required|string',
            'auction_season' => 'required|string',
            'auction_date' => 'required|date',
            'auction_time' => 'required|date_format:H:i',
            'points_per_team' => 'required|integer',
            'base_bid' => 'required|integer',
            'bid_increase_by' => 'required|integer',
            'max_players_per_team' => 'required|integer',
            'min_players_per_team' => 'required|integer',
            'remove_logo' => 'nullable|boolean',
            'sport_type' => 'required|in:cricket,badminton',
        ]);

        if ($request->boolean('remove_logo') && $auction->auction_logo_public_id) {
            // Delete old logo from Cloudinary
            $this->deleteFromCloudinary($auction->auction_logo_public_id);
            $auction->auction_logo = null;
            $auction->auction_logo_public_id = null;
        }

        if ($request->hasFile('auction_logo')) {
            if ($auction->auction_logo_public_id) {
                $this->deleteFromCloudinary($auction->auction_logo_public_id);
            }

            $file = $request->file('auction_logo');
            \Log::info('Updating auction with new file: ' . $file->getClientOriginalName());
            $result = $this->uploadToCloudinary($file, 'auction_logos');

            if (!empty($result['secure_url'])) {
                $auction->auction_logo = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $auction->auction_logo = $result['url'];
            }

            if (!empty($result['public_id'])) {
                $auction->auction_logo_public_id = $result['public_id'];
            }
        }

        // Update other fields
        $auction->auction_name = $request->input('auction_name');
        $auction->auction_season = $request->input('auction_season');
        $auction->auction_date = $request->input('auction_date');
        $auction->auction_time = $request->input('auction_time');
        $auction->points_per_team = $request->input('points_per_team');
        $auction->base_bid = $request->input('base_bid');
        $auction->bid_increase_by = $request->input('bid_increase_by');
        $auction->max_players_per_team = $request->input('max_players_per_team');
        $auction->min_players_per_team = $request->input('min_players_per_team');
        $auction->sport_type = $request->input('sport_type');

        $auction->save();

        if ($request->has('amount_available') && $request->amount_available > $auction->points_per_team) {
            return response()->json(['error' => 'Points Available cannot exceed points per team'], 422);
        }

        return response()->json(['message' => 'Auction updated successfully!', 'auction' => $auction], 200);
    }

    public function destroy($id)
    {
        $auction = Auction::findOrFail($id);

        if ($auction->auction_logo_public_id) {
            $this->deleteFromCloudinary($auction->auction_logo_public_id);
        }

        $auction->delete();

        return response()->json(['message' => 'Auction deleted successfully!'], 200);
    }

    public function restartAuction($auction_id)
    {
        Player::where('auction_id', $auction_id)
            ->update([
                'is_sold' => false,
                'sold_price' => null,
                'sold_team_id' => null,
                'sold_status' => null,
            ]);

        return response()->json(['message' => 'Auction restarted successfully.'], 200);
    }

    public function playerReauction($player_id)
    {
        $player = Player::find($player_id);

        if (!$player) {
            return response()->json(['error' => 'Player not found.'], 404);
        }

        $player->is_sold = false;
        $player->sold_price = null;
        $player->sold_team_id = null;
        $player->sold_status = null;
        $player->save();

        return response()->json(['message' => 'Player reauctioned successfully.', 'player' => $player], 200);
    }

    public function validateAuctionSetup($auction_id)
    {
        $teams = \App\Models\Team::where('auction_id', $auction_id)->get();
        $players = \App\Models\Player::where('auction_id', $auction_id)->get();

        $hasTeams = $teams->count() > 0;
        $hasPlayers = $players->count() > 0;

        return response()->json([
            'is_valid' => $hasTeams && $hasPlayers,
            'has_teams' => $hasTeams,
            'has_players' => $hasPlayers,
        ]);
    }

    public function upcomingAuctions()
    {
        $today = now()->toDateString();

        $upcomingAuctions = Auction::where('auction_date', '>=', $today)
            ->orderBy('auction_date', 'asc')
            ->get();

        return response()->json([
            'message' => 'Upcoming auctions fetched successfully.',
            'upcoming_auctions' => $upcomingAuctions,
        ], 200);
    }
}
