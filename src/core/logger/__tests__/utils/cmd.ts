import { exec } from 'child_process'

export async function cmd(command: string, executePath: string) {
  await new Promise((resolve, reject) => {
    exec(command, { cwd: executePath }, (error, stdout, stderr) => {
      if (error !== null) {
        reject(stderr)
      } else {
        resolve(stdout)
      }
    })
  })
}
