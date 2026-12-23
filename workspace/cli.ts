#!/usr/bin/env node
import path from 'node:path'

import { c, Cli, Completion } from '@pingid/lib-api/cli'
import { Repo, Shell } from '@pingid/lib-workspace'

const root = (...parts: string[]) => path.join(import.meta.dirname, '../', ...parts)

const build = c.cmd({
  name: 'build',
  description: 'Build the source',
  options: {},
  handle: async () => {
    Shell.io`vite build --config ${root('workspace/package/vite.config.ts')}`
  },
})

const versions = c.cmd({
  name: 'versions',
  description: 'Build the source',
  options: {},
  handle: async () => {
    const repo = await Repo.discover()
    const all = await repo.tags();
    const blds = all.filter(x => x.startsWith('build-')).map(x => x.replace('build-','')).map(Number).sort((a,b) => b - a).map(x => `build-${x}`);
    console.log(blds.slice(0,6).join('\n'))
  },
})

const publish = c.cmd({
  name: 'publish',
  description: 'Build source and publish to dev release branch',
  options: {
    branch: c.str({
      description: 'The branch to push the build to',
      complete: async () => (await Repo.discover()).branches(),
    }),
  },
  handle: async ({ branch = 'pkg' }) => {
    const repo = await Repo.discover()

    await using tree = await repo.worktree(branch, { path: root('.cache/.worktrees', branch) })

    await Shell.io`find ${tree.dir} -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +`
    await Shell.io`cp -R ${repo.dir}/pkg/ ${tree.dir}`

    await tree.add()

    // Skip when the staged tree matches the last build.
    if (!(await tree.staged())) return console.log('No changes; skipping build')

    const tags = await tree.tags('build-*')
    const last = tags.map((t) => parseInt(t.slice('build-'.length), 10)).filter(Number.isFinite)
    const tag = `build-${Math.max(0, ...last) + 1}`

    // The branch carries one flattened commit, so each build amends it rather than stacking.
    await tree.commit().amend().no_edit()
    await tree.tag(tag)
    await tree.push('origin', `HEAD:${branch}`).force()
    await tree.push('origin', tag)

    console.log(`Built and pushed to ${branch} and tagged ${tag}`)
  },
})

const api = c.cmd({
  name: 'workspace',
  description: 'Workspace CLI',
  commands: {
    build,
    publish,
    versions
  },
})

// Installed as `ws`, so the script is generated with `ws completion zsh --name ws`.
Cli.for(api).with(Completion.command()).run(process.argv.slice(2))
