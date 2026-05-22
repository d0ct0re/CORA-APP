import { create } from 'zustand'

export const useAppStore = create((set) => ({
  token: typeof localStorage !== 'undefined' ? localStorage.getItem('cora_token') : null,
  nombre: typeof localStorage !== 'undefined' ? localStorage.getItem('cora_nombre') : null,
  rol: typeof localStorage !== 'undefined' ? localStorage.getItem('cora_rol') : null,
  vistaGerente: true,
  setVistaGerente: (v) => set({ vistaGerente: v }),
  login: (token, nombre, rol) => {
    localStorage.setItem('cora_token', token)
    localStorage.setItem('cora_nombre', nombre || '')
    localStorage.setItem('cora_rol', rol || 'gerente')
    set({ token, nombre: nombre || '', rol: rol || 'gerente' })
  },
  logout: () => {
    localStorage.removeItem('cora_token')
    localStorage.removeItem('cora_nombre')
    localStorage.removeItem('cora_rol')
    set({ token: null, nombre: null, rol: null })
  },
}))
