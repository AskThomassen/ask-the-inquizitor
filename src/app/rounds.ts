// Every round on the menu. Server-only: imports the data just to count it.
import usa from "./geography/usa/states.json";
import europe from "./geography/europe/country_capitols.json";
import asia from "./geography/asia/country_capitols.json";
import africa from "./geography/africa/country_capitols.json";
import general from "./general-sports/general.json";
import grounds from "./football/stadiums.json";
import nfl from "./american-sports/nfl/location.json";
import nhl from "./american-sports/icehockey/location.json";
import nba from "./american-sports/basketball/location.json";
import mlb from "./american-sports/baseball/location.json";
import movies from "./movies/movies.json";
import tv from "./tv-series/series.json";
import games from "./video-games/game.json";
import cocktails from "./cocktails/cocktails.json";
import flags from "./image-quizes/flags/flags_quiz.json";
import groundPics from "./image-quizes/football/stadiums.json";
import tilwNumbers from "./til-w/players.json";
import tilwFaces from "./image-quizes/til-w/players.json";

export interface Round {
  href: string;
  title: string;
  blurb: string;
  count: number;
  picture?: boolean;
}

export interface Section {
  key: string;
  title: string;
  blurb: string;
  href?: string;
  rounds: Round[];
}

export const SECTIONS: Section[] = [
  {
    key: "geography",
    title: "Geography",
    blurb: "Capitals, countries and states.",
    href: "/geography",
    rounds: [
      { href: "/geography/usa", title: "US state capitals", blurb: "We name the state, you name its capital.", count: usa.length },
      { href: "/geography/europe", title: "Capitals of Europe", blurb: "We give the capital, you name the country.", count: europe.length },
      { href: "/geography/asia", title: "Capitals of Asia", blurb: "We give the capital, you name the country.", count: asia.length },
      { href: "/geography/africa", title: "Capitals of Africa", blurb: "We give the capital, you name the country.", count: africa.length },
    ],
  },
  {
    key: "sport",
    title: "Sport",
    blurb: "Records, trophies and grounds.",
    rounds: [
      { href: "/general-sports", title: "Sports general knowledge", blurb: "Records, firsts and famous moments.", count: general.length },
      { href: "/football", title: "Football grounds", blurb: "We name the stadium, you name the club.", count: grounds.length },
    ],
  },
  {
    key: "american-sports",
    title: "American sports",
    blurb: "City first, team name second.",
    href: "/american-sports",
    rounds: [
      { href: "/american-sports/nfl", title: "NFL", blurb: "We name the city, you name the team.", count: nfl.length },
      { href: "/american-sports/icehockey", title: "NHL", blurb: "We name the city, you name the team.", count: nhl.length },
      { href: "/american-sports/basketball", title: "NBA", blurb: "We name the city, you name the team.", count: nba.length },
      { href: "/american-sports/baseball", title: "MLB", blurb: "We name the city, you name the team.", count: mlb.length },
    ],
  },
  {
    key: "screen",
    title: "Film, TV & games",
    blurb: "Know them by their characters.",
    rounds: [
      { href: "/movies", title: "Movies", blurb: "Name the film from its main characters.", count: movies.length },
      { href: "/tv-series", title: "TV shows", blurb: "Name the show from its main characters.", count: tv.length },
      { href: "/video-games", title: "Video games", blurb: "Name the game from its hero.", count: games.length },
    ],
  },
  {
    key: "bar",
    title: "Behind the bar",
    blurb: "You should know this one.",
    rounds: [
      { href: "/cocktails", title: "Cocktails", blurb: "Name the cocktail from what goes in it.", count: cocktails.length },
    ],
  },
  {
    key: "pictures",
    title: "Picture round",
    blurb: "Pass the sheet around the table.",
    href: "/image-quizes",
    rounds: [
      { href: "/image-quizes/flags", title: "Flags of the world", blurb: "Name the country.", count: flags.length, picture: true },
      { href: "/image-quizes/football", title: "Football grounds", blurb: "Name the stadium or the club.", count: groundPics.length, picture: true },
    ],
  },
  {
    key: "til-w",
    title: "Til-W",
    blurb: "Know your squad.",
    rounds: [
      { href: "/image-quizes/til-w", title: "Who's that player?", blurb: "First name, surname or both.", count: tilwFaces.length, picture: true },
      { href: "/til-w", title: "Shirt numbers", blurb: "We name the player, you give the number.", count: tilwNumbers.length },
    ],
  },
];

export function section(key: string): Section {
  const s = SECTIONS.find((s) => s.key === key);
  if (!s) throw new Error(`Unknown section ${key}`);
  return s;
}
