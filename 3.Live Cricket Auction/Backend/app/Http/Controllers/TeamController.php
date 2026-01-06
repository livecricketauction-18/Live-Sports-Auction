<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Team;
use App\Models\Player;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class TeamController extends Controller
{
    protected function uploadToCloudinary($file, $folder = 'team_logos')
    {
        try {
            $path = $file->getRealPath();
            \Log::info('Uploading team file to Cloudinary, path: ' . $path . ' originalName: ' . $file->getClientOriginalName());

            $cloudinary = new \Cloudinary\Cloudinary();

            $result = $cloudinary->uploadApi()->upload($path, [
                'folder' => $folder,
                'use_filename' => true,
                'unique_filename' => true,
                'overwrite' => false,
            ]);

            \Log::info('Cloudinary SDK upload result (raw): ' . print_r($result, true));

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
            $res = $cloudinary->uploadApi()->destroy($publicId, ['invalidate' => true]);
            \Log::info('Cloudinary SDK destroy result: ' . print_r($res, true));
        } catch (\Throwable $e) {
            \Log::error('Cloudinary delete failed (SDK): ' . $e->getMessage(), [
                'public_id' => $publicId,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    public function getTeamsByAuction($auction_id)
    {
        $teams = Team::where('auction_id', $auction_id)->get();
        return response()->json(['teams' => $teams]);
    }

    private function generateTeamCode(string $shortName): string
    {
        $letters = strtoupper(preg_replace('/[^A-Z]/i', '', $shortName));
        $letters = substr($letters, 0, 4);
        $digitsNeeded = 8 - strlen($letters);
        $numbers = '';
        for ($i = 0; $i < $digitsNeeded; $i++) {
          $numbers .= random_int(0, 9);
        }
       return $letters . $numbers;
    }

    public function addTeam(Request $request)
    {
        $request->validate([
            'team_name' => 'required',
            'team_short_name' => 'required',
            'owner_name' => 'required',
            'owner_contact' => 'required',
            'amount_available' => 'required|integer',
            'auction_id' => 'required|exists:auctions,id',
            'team_logo' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
        ]);

       $team = new Team();
       do {
         $teamCode = $this->generateTeamCode($request->team_short_name);
       } while (Team::where('team_code', $teamCode)->exists());

       $team->team_code = $teamCode;

        if ($request->hasFile('team_logo')) {
            $file = $request->file('team_logo');
            $result = $this->uploadToCloudinary($file, 'team_logos');

            if (!empty($result['secure_url'])) {
                $team->team_logo = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $team->team_logo = $result['url'];
            }

            if (!empty($result['public_id'])) {
                $team->team_logo_public_id = $result['public_id'];
            }
        }

        $team->team_name = $request->team_name;
        $team->team_short_name = $request->team_short_name;
        $team->owner_name = $request->owner_name;
        $team->owner_contact = $request->owner_contact;
        $team->amount_available = $request->amount_available;
        $team->details = $request->details;
        $team->auction_id = $request->auction_id;
        $team->save();

        return response()->json(['message' => 'Team added successfully!', 'team' => $team], 200);
    }

    public function show($auction_id, $team_id)
    {
        $team = Team::where('auction_id', $auction_id)->findOrFail($team_id);
        return response()->json(['team' => $team]);
    }

    public function update(Request $request, $auction_id, $team_id)
    {
        $team = Team::where('auction_id', $auction_id)->findOrFail($team_id);

        $request->validate([
            'team_name' => 'required',
            'team_short_name' => 'required',
            'owner_name' => 'required',
            'owner_contact' => 'required',
            'amount_available' => 'required|integer',
            'details' => 'nullable|string',
            'team_logo' => 'nullable|image|mimes:jpeg,png,jpg,webp|max:5120',
            'remove_logo' => 'nullable|boolean',
        ]);

        // If front-end set remove_logo flag, delete existing remote image
        if ($request->boolean('remove_logo') && $team->team_logo_public_id) {
            $this->deleteFromCloudinary($team->team_logo_public_id);
            $team->team_logo = null;
            $team->team_logo_public_id = null;
        }

        // If new file is uploaded, delete previous public id then upload new
        if ($request->hasFile('team_logo')) {
            if ($team->team_logo_public_id) {
                $this->deleteFromCloudinary($team->team_logo_public_id);
            }

            $file = $request->file('team_logo');
            $result = $this->uploadToCloudinary($file, 'team_logos');

            if (!empty($result['secure_url'])) {
                $team->team_logo = $result['secure_url'];
            } elseif (!empty($result['url'])) {
                $team->team_logo = $result['url'];
            }

            if (!empty($result['public_id'])) {
                $team->team_logo_public_id = $result['public_id'];
            }
        }

        // Update fields
        $team->team_name = $request->team_name;
        $team->team_short_name = $request->team_short_name;
        $team->owner_name = $request->owner_name;
        $team->owner_contact = $request->owner_contact;
        $team->amount_available = $request->amount_available;
        $team->details = $request->details;
        $team->save();

        return response()->json(['message' => 'Team updated successfully', 'team' => $team], 200);
    }

    public function destroy($auction_id, $team_id)
    {
        $team = Team::where('auction_id', $auction_id)->findOrFail($team_id);

        // delete remote logo if exists
        if ($team->team_logo_public_id) {
            $this->deleteFromCloudinary($team->team_logo_public_id);
        }

        $team->delete();

        return response()->json(['message' => 'Team deleted successfully'], 200);
    }

    public function teamPlayers($auctionId, $teamId)
    {
        $players = Player::where('auction_id', $auctionId)
            ->where('team_id', $teamId)
            ->where('is_sold', 1)
            ->get();

        $team = Team::findOrFail($teamId);

        return response()->json([
            'players' => $players,
            'team_name' => $team->team_name,
        ]);
    }
}
