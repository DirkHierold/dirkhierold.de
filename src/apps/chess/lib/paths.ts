/** All routes of the chess app; it is mounted at /chess. */
export const paths = {
  home: '/chess',
  repertoire: (repertoireId: string) => `/chess/repertoire/${repertoireId}`,
  chapter: (repertoireId: string, chapterId: string) => `/chess/repertoire/${repertoireId}/chapter/${chapterId}`,
};
