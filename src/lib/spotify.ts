// =============================================================
// spotify.ts — All the logic for talking to Spotify's API
// =============================================================
// This file handles:
//   1. Generating a login URL (so the user can sign in with Spotify)
//   2. Exchanging the auth code for an access token
//   3. Fetching the user's liked songs
//   4. Creating a playlist and adding tracks to it
// =============================================================

const CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID!;
const REDIRECT_URI = process.env.NEXT_PUBLIC_REDIRECT_URI!;

// "Scopes" tell Spotify what permissions we need.
// - user-library-read: read the user's liked songs
// - playlist-modify-public: create public playlists
// - playlist-modify-private: create private playlists
const SCOPES = [
    "user-library-read",
    "playlist-modify-public",
    "playlist-modify-private",
].join(" ");

// --- PKCE Helpers ---
// PKCE (Proof Key for Code Exchange) is a secure way to authenticate
// without needing a client secret on the frontend. It works by:
//   1. Generate a random "code verifier" string
//   2. Hash it to create a "code challenge"
//   3. Send the challenge to Spotify when logging in
//   4. Send the original verifier when exchanging for a token
//   5. Spotify checks that the verifier matches the challenge

function generateRandomString(length: number): string {
    const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const values = crypto.getRandomValues(new Uint8Array(length));
    return values.reduce((acc, x) => acc + possible[x % possible.length], "");
}

async function sha256(plain: string): Promise<ArrayBuffer> {
    const encoder = new TextEncoder();
    const data = encoder.encode(plain);
    return window.crypto.subtle.digest("SHA-256", data);
}

function base64encode(input: ArrayBuffer): string {
    return btoa(String.fromCharCode(...new Uint8Array(input)))
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
}

// --- Login ---
// This function redirects the user to Spotify's login page.
// After they log in and approve permissions, Spotify redirects them
// back to our /callback page with an authorization code.

export async function redirectToSpotifyLogin(): Promise<void> {
    const codeVerifier = generateRandomString(64);
    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64encode(hashed);

    // Save the verifier so we can use it later in the callback
    window.localStorage.setItem("code_verifier", codeVerifier);

    const params = new URLSearchParams({
        response_type: "code",
        client_id: CLIENT_ID,
        scope: SCOPES,
        redirect_uri: REDIRECT_URI,
        code_challenge_method: "S256",
        code_challenge: codeChallenge,
        show_dialog: "true", // Force Spotify to re-show the permission screen
    });

    // This navigates the browser to Spotify's login page
    window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

// --- Token Exchange ---
// After login, Spotify gives us a temporary "code".
// We exchange that code for an "access token" which lets us make API calls.

export async function exchangeCodeForToken(code: string): Promise<string> {
    const codeVerifier = localStorage.getItem("code_verifier")!;

    const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: CLIENT_ID,
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: codeVerifier,
        }),
    });

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error_description || data.error);
    }

    // Log the scopes Spotify actually granted
    console.log("🔑 Token scopes granted:", data.scope);
    console.log("🔑 Token type:", data.token_type);

    // Save the token and scopes so we can use it for API calls
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("token_scopes", data.scope || "none");
    return data.access_token;
}

// --- Get Current User ---
// Fetches the logged-in user's profile (we need their user ID to create playlists)

export async function getCurrentUser(token: string) {
    const res = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
}

// --- Fetch ALL Liked Songs ---
// Spotify only returns 50 songs per request, so we have to "paginate"
// (keep asking for the next 50 until there are no more).
// The onProgress callback lets us update the UI with how many we've fetched.

export interface SpotifyTrack {
    track: {
        id: string;
        name: string;
        uri: string;
        album: {
            name: string;
            images: { url: string }[];
        };
        artists: { name: string; id: string }[];
    };
}

export async function fetchAllLikedSongs(
    token: string,
    onProgress?: (fetched: number, total: number) => void
): Promise<SpotifyTrack[]> {
    const allTracks: SpotifyTrack[] = [];
    let url: string | null = "https://api.spotify.com/v1/me/tracks?limit=50";

    while (url) {
        const res = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        allTracks.push(...data.items);

        if (onProgress) {
            onProgress(allTracks.length, data.total);
        }

        // data.next is the URL for the next page, or null if we're done
        url = data.next;
    }

    return allTracks;
}

// --- Filter Songs by Artists ---
// Takes the full list of liked songs and a list of artist names,
// returns only the songs where at least one artist matches.

export function filterByArtists(
    tracks: SpotifyTrack[],
    artistNames: string[]
): SpotifyTrack[] {
    // Lowercase everything for case-insensitive matching
    const normalizedNames = artistNames.map((n) => n.trim().toLowerCase());

    return tracks.filter((item) =>
        item.track.artists.some((artist) =>
            normalizedNames.includes(artist.name.toLowerCase())
        )
    );
}

// --- Create Playlist ---
// Creates a new empty playlist on the user's Spotify account.
// Returns both the playlist ID (for adding tracks) and the Spotify URL (for opening it).

export async function createPlaylist(
    token: string,
    _userId: string,
    name: string,
    description: string
): Promise<{ id: string; url: string }> {
    // Using /me/playlists instead of /users/{id}/playlists
    // This is more reliable as it doesn't require matching the user ID
    const res = await fetch(
        `https://api.spotify.com/v1/me/playlists`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                name,
                description,
                public: true,
            }),
        }
    );

    const data = await res.json();
    console.log("Create playlist response:", res.status, data);

    if (!res.ok) {
        throw new Error(
            `${res.status}: ${data?.error?.message || JSON.stringify(data)}`
        );
    }

    return {
        id: data.id,
        url: data.external_urls?.spotify || `https://open.spotify.com/playlist/${data.id}`,
    };
}

// --- Add Tracks to Playlist ---
// Adds songs to a playlist. Spotify allows max 100 per request,
// so we batch them if there are more.

export async function addTracksToPlaylist(
    token: string,
    playlistId: string,
    trackUris: string[]
): Promise<void> {
    console.log(`Adding ${trackUris.length} tracks to playlist ${playlistId}`);
    console.log("Track URIs:", trackUris.slice(0, 5), "...");

    // Small delay to let Spotify register the new playlist
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Add tracks in batches of 100 using query parameter format
    for (let i = 0; i < trackUris.length; i += 100) {
        const chunk = trackUris.slice(i, i + 100);

        // Try with URIs as query parameter (alternative Spotify API format)
        const uriParam = chunk.join(",");
        const url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?uris=${encodeURIComponent(uriParam)}`;

        console.log(`Batch ${i / 100 + 1} URL:`, url);

        const res = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        const data = await res.json();
        console.log(`Add tracks batch ${i / 100 + 1} response:`, res.status, data);

        if (!res.ok) {
            throw new Error(
                `Failed to add tracks: ${res.status} - ${data?.error?.message || JSON.stringify(data)}`
            );
        }
    }
}
