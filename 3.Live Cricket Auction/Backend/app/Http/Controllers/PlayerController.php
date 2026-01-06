<?php

namespace App\Http\Controllers;

use App\Models\Player;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class PlayerController extends Controller
{
    // Upload using Cloudinary SDK (same pattern as your AuctionController)
    protected function uploadToCloudinary($file, $folder = 'player_images')
    {
        try {
            $path = $file->getRealPath();
            Log::info('Uploading player file to Cloudinary, path: ' . $path . ' originalName: ' . $file->getClientOriginalName());

            $cloudinary = new \Cloudinary\Cloudinary();

            $result = $cloudinary->uploadApi()->upload($path, [
                'folder' => $folder,
                'use_filename' => true,
                'unique_filename' => true,
                'overwrite' => false,
            ]);

            Log::info('Cloudinary SDK upload result (raw): ' . print_r($result, true));

            if (is_object($result)) {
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
            Log::error('Cloudinary SDK upload exception: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            return null;
        }
    }

    protected function deleteFromCloudinary($publicId)
    {
        if (!$publicId) return;
        try {
            Log::info('Deleting Cloudinary public_id: ' . $publicId);
            $cloudinary = new \Cloudinary\Cloudinary();
            $res = $cloudinary->uploadApi()->destroy($publicId, ['invalidate' => true]);
            Log::info('Cloudinary destroy result: ' . print_r($res, true));
        } catch (\Throwable $e) {
            Log::error('Cloudinary delete failed: ' . $e->getMessage(), [
                'public_id' => $publicId,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    public function index($auction_id)
        {
            return Player::where('auction_id', $auction_id)->get();
        }

    public function store(Request $request)
        {
        $request->validate([
        'name' => 'required|string',
        'mobile' => 'required|string',
        'age' => 'required|integer',
        'auction_id' => 'required|integer',
        'sport_type' => 'required|in:cricket,badminton',
        'base_price' => 'required|numeric',

        // cricket only
        'batting_style' => 'required_if:sport_type,cricket|nullable|string',
        'bowling_style' => 'required_if:sport_type,cricket|nullable|string',
        'playing_style' => 'required_if:sport_type,cricket|nullable|string',

        // badminton only
        'playing_category' => 'required_if:sport_type,badminton|nullable|string',
        'player_style' => 'required_if:sport_type,badminton|nullable|string',
        'competitive_level' => 'required_if:sport_type,badminton|nullable|string',
        'dominant_hand' => 'required_if:sport_type,badminton|nullable|string',

        'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
         ]);


        $player = new Player($request->except('image'));

        if ($request->hasFile('image')) {
            // Upload to Cloudinary
            $result = $this->uploadToCloudinary($request->file('image'), 'player_images');
            if (!empty($result['secure_url'])) {
                $player->image = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $player->image = $result['url'];
            }
            if (!empty($result['public_id'])) {
                $player->image_public_id = $result['public_id'];
            }
        }

         if ($request->sport_type === 'cricket') {
            $player->playing_category = null;
            $player->player_style = null;
            $player->competitive_level = null;
            $player->dominant_hand = null;
        }

        if ($request->sport_type === 'badminton') {
            $player->playing_style = null;
            $player->batting_style = null;
            $player->bowling_style = null;
        }

            $player->save();

        return response()->json(['message' => 'Player created successfully', 'player' => $player], 201);
    }

    public function show($id)
    {
        $player = Player::findOrFail($id);
        return response()->json($player);
    }

    public function update(Request $request, $id)
    {
        $player = Player::findOrFail($id);

        $request->validate([
        'name' => 'required|string',
        'mobile' => 'nullable|string',
        'age' => 'nullable|integer',
        'jersey_name' => 'nullable|string',
        'jersey_number' => 'nullable|string',
        'jersey_style' => 'nullable|string',
        'jersey_size' => 'nullable|string',
        'base_price' => 'nullable|numeric',
        'batting_style' => 'nullable|string',
        'bowling_style' => 'nullable|string',
        'playing_style' => 'nullable|string',
        'image' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
        'remove_image' => 'nullable|boolean',
        'playing_category' => 'nullable|string',
        'player_style' => 'nullable|string',
        'competitive_level' => 'nullable|string',
        'dominant_hand' => 'nullable|string',
        ]);

        // If client requested to remove remote image
        if ($request->boolean('remove_image')) {
            // If image is on Cloudinary (public id exists) delete it
            if ($player->image_public_id) {
                $this->deleteFromCloudinary($player->image_public_id);
            } else {
                // If legacy local storage - attempt to delete from storage
                if ($player->image) {
                    // if stored as 'player_images/xxx' or '/storage/player_images/xxx'
                    $possible = str_replace('/storage/', '', $player->image);
                    Storage::disk('public')->delete($possible);
                }
            }

            $player->image = null;
            $player->image_public_id = null;
        }

        // If a new file is uploaded, delete previous remote image (if any) and upload new
        if ($request->hasFile('image')) {
            if ($player->image_public_id) {
                $this->deleteFromCloudinary($player->image_public_id);
            } else {
                // attempt to remove local file if it exists
                if ($player->image) {
                    $possible = str_replace('/storage/', '', $player->image);
                    Storage::disk('public')->delete($possible);
                }
            }

            $result = $this->uploadToCloudinary($request->file('image'), 'player_images');
            if (!empty($result['secure_url'])) {
                $player->image = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $player->image = $result['url'];
            }
            if (!empty($result['public_id'])) {
                $player->image_public_id = $result['public_id'];
            }
        }

        // Update other fields (except image handled above)
        $player->name = $request->input('name', $player->name);
        $player->mobile = $request->input('mobile', $player->mobile);
        $player->age = $request->input('age', $player->age);
        $player->jersey_name = $request->input('jersey_name', $player->jersey_name);
        $player->jersey_number = $request->input('jersey_number', $player->jersey_number);
        $player->jersey_style = $request->input('jersey_style', $player->jersey_style);
        $player->jersey_size = $request->input('jersey_size', $player->jersey_size);
        $player->batting_style = $request->input('batting_style', $player->batting_style);
        $player->bowling_style = $request->input('bowling_style', $player->bowling_style);
        $player->playing_style = $request->input('playing_style', $player->playing_style);
        $player->base_price = $request->input('base_price', $player->base_price);
        $player->playing_category = $request->input('playing_category');
        $player->player_style = $request->input('player_style');
        $player->competitive_level = $request->input('competitive_level');
        $player->dominant_hand = $request->input('dominant_hand');

           if ($request->sport_type === 'cricket') {
            $player->playing_category = null;
            $player->player_style = null;
            $player->competitive_level = null;
            $player->dominant_hand = null;
        }

        if ($request->sport_type === 'badminton') {
            $player->playing_style = null;
            $player->batting_style = null;
            $player->bowling_style = null;
        }

        $player->save();

        return response()->json(['message' => 'Player updated successfully!', 'player' => $player], 200);
    }

    public function destroy($id)
    {
        $player = Player::findOrFail($id);

        if ($player->image_public_id) {
            $this->deleteFromCloudinary($player->image_public_id);
        } else {
            if ($player->image) {
                $possible = str_replace('/storage/', '', $player->image);
                Storage::disk('public')->delete($possible);
            }
        }

        $player->delete();

        return response()->json(['message' => 'Player deleted successfully']);
    }

    // --- other existing endpoints kept as-is (sellPlayer, markAsSold, markAsUnsold) ---
    public function sellPlayer(Request $request)
    {
        $player = Player::findOrFail($request->player_id);
        $player->team_id = $request->team_id;
        $player->sold_price = $request->sold_price;
        $player->is_sold = 1;
        $player->save();

        return response()->json(['message' => 'Player sold successfully']);
    }

    public function markAsSold(Request $request, $id)
    {
        $request->validate([
            'team_id' => 'required|exists:teams,id',
            'sold_price' => 'required|numeric|min:1',
        ]);

        try {
            $player = Player::findOrFail($id);

            if ($player->is_sold) {
                return response()->json([
                    'error' => 'Player already sold to another team!',
                    'team_id' => $player->team_id,
                    'team_name' => $player->team->team_name ?? null,
                ], 400);
            }

            $player->team_id = $request->input('team_id');
            $player->sold_price = $request->input('sold_price');
            $player->is_sold = 1;
            $player->sold_status = 'sold';
            $player->sold_team_id = $request->team_id;
            $player->save();

            return response()->json(['message' => 'Player marked as sold successfully.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Something went wrong: ' . $e->getMessage()], 500);
        }
    }

    public function markAsUnsold($id)
    {
        try {
            $player = Player::findOrFail($id);

            $player->team_id = null;
            $player->sold_price = null;
            $player->is_sold = 0;
            $player->sold_status = 'unsold';
            $player->save();

            return response()->json(['message' => 'Player marked as unsold successfully.']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Something went wrong: ' . $e->getMessage()], 500);
        }
    }
}
