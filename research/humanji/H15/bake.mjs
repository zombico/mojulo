import {bake} from './effort.mjs'
import fs from 'node:fs'
fs.writeFileSync('work.json',JSON.stringify(bake()))
