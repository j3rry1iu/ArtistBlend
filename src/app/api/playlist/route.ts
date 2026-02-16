// =============================================================
// /api/playlist — Server-side API route for playlist operations
// =============================================================
// This runs on the server (Node.js), not in the browser.
// Moving Spotify write operations server-side to bypass any
// browser-related restrictions (CORS, PKCE token limitations, etc.)
// =============================================================

import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    const { token, playlistId, trackUris, action, userId, name, description } =
        await request.json();

    // --- Action: Create Playlist ---
    if (action === "create") {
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
                    public: false,
                }),
            }
        );

        const data = await res.json();
        console.log("[Server] Create playlist:", res.status, data?.id);

        if (!res.ok) {
            return NextResponse.json(
                { error: data?.error?.message || "Failed to create playlist" },
                { status: res.status }
            );
        }

        return NextResponse.json({
            id: data.id,
            url:
                data.external_urls?.spotify ||
                `https://open.spotify.com/playlist/${data.id}`,
        });
    }

    // --- Action: Add Tracks ---
    if (action === "addTracks") {
        console.log(
            `[Server] Adding ${trackUris.length} tracks to ${playlistId}`
        );

        // Add in batches of 100
        for (let i = 0; i < trackUris.length; i += 100) {
            const chunk = trackUris.slice(i, i + 100);

            const res = await fetch(
                `https://api.spotify.com/v1/playlists/${playlistId}/items`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ uris: chunk }),
                }
            );

            const data = await res.json();
            console.log(
                `[Server] Add tracks batch ${i / 100 + 1}:`,
                res.status,
                data
            );

            if (!res.ok) {
                return NextResponse.json(
                    {
                        error:
                            data?.error?.message || "Failed to add tracks",
                        status: res.status,
                        details: data,
                    },
                    { status: res.status }
                );
            }
        }

        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
