// =============================================================
// /callback — This page handles Spotify's redirect after login
// =============================================================
// When a user logs in to Spotify, Spotify redirects their browser to:
//   http://localhost:3000/callback?code=SOME_CODE_HERE
//
// This page:
//   1. Reads the "code" from the URL
//   2. Exchanges it for an access token
//   3. Redirects to the home page
// =============================================================

"use client"; // This tells Next.js this page runs in the browser (not the server)

import { useEffect, useState } from "react";
import { exchangeCodeForToken } from "@/lib/spotify";

export default function CallbackPage() {
    const [status, setStatus] = useState("Connecting to Spotify...");

    useEffect(() => {
        // This runs once when the page loads
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get("code");
        const error = urlParams.get("error");

        if (error) {
            setStatus(`Spotify denied access: ${error}`);
            return;
        }

        if (code) {
            exchangeCodeForToken(code)
                .then(() => {
                    setStatus("Success! Redirecting...");
                    // Go back to the home page
                    window.location.href = "/";
                })
                .catch((err) => {
                    setStatus(`Error: ${err.message}`);
                });
        } else {
            setStatus("No authorization code found.");
        }
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
            <div className="text-center">
                <div className="inline-block w-8 h-8 border-4 border-[#1DB954] border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-white text-lg">{status}</p>
            </div>
        </div>
    );
}
