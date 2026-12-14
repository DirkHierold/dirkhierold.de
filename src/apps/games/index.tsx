import { Route, Routes } from "react-router"

import { GameList } from "@/apps/games/components/game-list"
import { GamePlayer } from "@/apps/games/components/game-player"
import { useDocumentMeta } from "@/hooks/use-document-meta"

/** Collection of small Phaser games: overview at /games, each game at /games/<id>. */
export default function GamesApp() {
  useDocumentMeta({ title: "Games" })
  return (
    <Routes>
      <Route index element={<GameList />} />
      <Route path=":gameId" element={<GamePlayer />} />
    </Routes>
  )
}
