// A game that is not hosted yet shows this card, not a fake game. The phone passes ?lang=en|vi&title=<the game's title>; nothing else is read or asked for.
(function () {
  var q = new URLSearchParams(location.search), vi = q.get('lang') === 'vi'
  document.documentElement.lang = vi ? 'vi' : 'en'
  document.getElementById('title').textContent = (q.get('title') || '').slice(0, 40)
  document.getElementById('soon').textContent = vi ? 'Sắp ra mắt' : 'Coming soon'
  document.getElementById('note').textContent = vi ? 'Game này chưa có ở đây. Hãy quay lại sớm nhé.' : 'This game is not here yet. Come back soon.'
  document.title = vi ? 'Sắp ra mắt' : 'Coming soon'
})()
