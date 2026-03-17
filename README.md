# ArtistBlend 🎵

**ArtistBlend** is a sleek, modern web application that lets you instantly create Spotify playlists by combining your "Liked Songs" from specific artists. 

Whether you're in the mood for a "Chill Indie" mix or a "Power Pop" session, ArtistBlend scans your library and builds the perfect playlist in seconds.

## ✨ Features

- **Spotify Integration**: Secure authentication using Spotify's OAuth 2.0 PKCE flow.
- **Instant Library Search**: Scans your entire "Liked Songs" library to find matches.
- **Multi-Artist Blending**: Enter multiple artists to create a diverse yet focused mix.
- **One-Click Playlist Creation**: Generates and populates a new playlist directly in your Spotify account.
- **Modern UI**: A responsive, dark-themed interface built with Next.js and Tailwind CSS.

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Library**: [React](https://reactjs.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **API**: [Spotify Web API](https://developer.spotify.com/documentation/web-api/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)

## 🚀 Getting Started

To run ArtistBlend locally, follow these steps:

### Prerequisites

- A [Spotify Developer](https://developer.spotify.com/) account.
- [Node.js](https://nodejs.org/) (v18 or higher recommended).
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/).

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/j3rry1iu/ArtistBlend.git
   cd ArtistBlend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Create a `.env.local` file in the root directory and add your Spotify credentials:
   ```env
   NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id_here
   NEXT_PUBLIC_REDIRECT_URI=http://localhost:3000/callback
   ```
   *Note: Ensure `http://localhost:3000/callback` is added to your Redirect URIs in the Spotify Developer Dashboard.*

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Open the app**:
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 How it Works

1. **Login**: Click "Login with Spotify" to authorize the app.
2. **Enter Artists**: Type the names of artists you want to include (e.g., *Olivia Dean, Clairo, Laufey*).
3. **Generate**: ArtistBlend will scan your Liked Songs for any tracks by those artists.
4. **Enjoy**: View the tracklist and click "Open in Spotify" to start listening!

## 📄 License

This project is licensed under the MIT License.

---
Built with ❤️ by [j3rry1iu](https://github.com/j3rry1iu)
