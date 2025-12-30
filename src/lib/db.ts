import Dexie, { Table } from 'dexie'
import type { Link } from '../types'

class BoltShareDB extends Dexie {
  links!: Table<Link, string>

  constructor() {
    super('BoltShareDB')
    this.version(1).stores({
      links: 'id, timestamp, status, direction'
    })
  }
}

export const db = new BoltShareDB()

export async function addLink(link: Link): Promise<string> {
  return db.links.add(link)
}

export async function updateLinkStatus(id: string, status: Link['status']): Promise<number> {
  return db.links.update(id, { status })
}

export async function getLink(id: string): Promise<Link | undefined> {
  return db.links.get(id)
}

export async function getAllLinks(): Promise<Link[]> {
  return db.links.orderBy('timestamp').reverse().toArray()
}

export async function getOutgoingLinks(): Promise<Link[]> {
  return db.links.where('direction').equals('outgoing').reverse().sortBy('timestamp')
}

export async function getIncomingLinks(): Promise<Link[]> {
  return db.links.where('direction').equals('incoming').reverse().sortBy('timestamp')
}

export async function getPendingLinks(): Promise<Link[]> {
  return db.links.where('status').equals('pending').toArray()
}

export async function deleteLink(id: string): Promise<void> {
  return db.links.delete(id)
}

export async function clearAllLinks(): Promise<void> {
  return db.links.clear()
}

export async function clearDeliveredLinks(): Promise<number> {
  return db.links.where('status').equals('delivered').delete()
}

