import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import type { AdminUsersStorageData } from './admin-auth'

const FILE_PATH =
  process.env.VERCEL || process.env.NOW_REGION
    ? path.join(os.tmpdir(), 'izem-admin-users-data.json')
    : path.join(process.cwd(), '.data', 'admin-users-data.json')

export async function readLocalAdminUsersData(): Promise<AdminUsersStorageData> {
  try {
    const raw = await fs.readFile(FILE_PATH, 'utf8')
    const data = JSON.parse(raw)
    return {
      deletedBuiltins: Array.isArray(data.deletedBuiltins) ? data.deletedBuiltins : [],
      users: Array.isArray(data.users) ? data.users : [],
    }
  } catch {
    return { deletedBuiltins: [], users: [] }
  }
}

export async function writeLocalAdminUsersData(data: AdminUsersStorageData): Promise<boolean> {
  try {
    await fs.mkdir(path.dirname(FILE_PATH), { recursive: true })
    await fs.writeFile(FILE_PATH, JSON.stringify(data, null, 2), 'utf8')
    return true
  } catch (e) {
    console.error('Error saving local admin users data:', e)
    return false
  }
}
