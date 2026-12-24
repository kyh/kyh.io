# Policing ICE

Documenting incidents of ICE overreach through crowdsourced video evidence.

## About

Policing ICE is a community-driven platform for collecting and sharing video documentation of U.S. Immigration and Customs Enforcement (ICE) activities. The site allows anyone to submit videos from social media platforms, we store these submissions so that they can be easily accessed and reviewed by the public. Each submission is categorized to be easily searchable by location, date, and description.

## Features

- **Video submissions** - Submit links from Twitter/X, YouTube, TikTok, Instagram, Facebook, Reddit, LinkedIn, and Pinterest
- **Community voting** - Vote on incidents as justified or unjustified
- **Search** - Find incidents by location, description, or date range
- **Anonymous participation** - No account required to vote or submit
- **Community moderation** - Anyone can report an incident; an admin reviews reports and hides it if needed

## Development

```bash
pnpm install
pnpm bootstrap   # .env from .env.example, local file:local.db with the schema
pnpm dev:policingice
```

## Tech Stack

- [Next.js](https://nextjs.org/) - Full-stack React framework
- [Drizzle ORM](https://orm.drizzle.team/) + [Turso](https://turso.tech/) - Database
- [better-auth](https://www.better-auth.com/) - Authentication
- [Tailwind CSS](https://tailwindcss.com/) - Styling

## License

MIT
