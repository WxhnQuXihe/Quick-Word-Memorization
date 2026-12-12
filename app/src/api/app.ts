import http from './http'

export function login(username: string, password: string): Promise<any> {
  return http.post('/auth/login', { username, password })
}

export function getHome(): Promise<any> {
  return http.get('/home')
}

export function listBooks(): Promise<any[]> {
  return http.get('/wordbooks')
}

export function listBookWords(bookId: number, pageNo = 1, pageSize = 50, keyword = ''): Promise<any> {
  return http.get(`/wordbooks/${bookId}/words`, { params: { pageNo, pageSize, keyword } })
}

export function getBookWord(bookId: number, wordId: number): Promise<any> {
  return http.get(`/wordbooks/${bookId}/words/${wordId}`)
}

export function selectBook(id: number): Promise<any> {
  return http.post(`/wordbooks/${id}/select`)
}

export function currentGroup(bookId: number): Promise<any> {
  return http.get('/study/current', { params: { wordbookId: bookId } })
}

export function nextGroup(groupId: number): Promise<any> {
  return http.post(`/study/group/${groupId}/next`)
}

export function markKnown(groupId: number, wordId: number): Promise<any> {
  return http.post(`/study/group/${groupId}/known/${wordId}`)
}

export function passWord(groupId: number, wordId: number): Promise<any> {
  return http.post(`/study/group/${groupId}/pass/${wordId}`)
}

export function toggleFavorite(groupId: number, wordId: number): Promise<boolean> {
  return http.post(`/study/group/${groupId}/favorite/${wordId}`)
}

export function listFavorites(pageNo = 1, pageSize = 20): Promise<any> {
  return http.get('/favorites', { params: { pageNo, pageSize } })
}

export function removeFavorite(wordId: number): Promise<any> {
  return http.delete(`/favorites/${wordId}`)
}

export function listKnown(pageNo = 1, pageSize = 20): Promise<any> {
  return http.get('/known', { params: { pageNo, pageSize } })
}

export function removeKnown(wordId: number): Promise<any> {
  return http.delete(`/known/${wordId}`)
}

export function submitFeedback(content: string, contact = ''): Promise<void> {
  return http.post('/feedback', { content, contact })
}

export function myFeedback(pageNo = 1, pageSize = 20): Promise<any> {
  return http.get('/feedback/mine', { params: { pageNo, pageSize } })
}

export function getAppVersion(): Promise<any> {
  return http.get('/app/version')
}

export function getAnnouncements(): Promise<any[]> {
  return http.get('/announcements')
}
