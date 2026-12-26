import {registerHooks} from 'node:module'
// Preload with NODE_OPTIONS so Node children share this check.
registerHooks({resolve(name,context,next){
  const result=next(name,context)
  if(/(?:^|\/)three(?:[./-]|$)|\/scene-three\.js$/i.test(result.url))throw Error('Unexpected Three dependency '+result.url)
  return result
}})
