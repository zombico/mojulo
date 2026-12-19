import data from '../../out/transfer/results.json'
import {review} from './transport.js'
review(data).catch(e=>{document.getElementById('api').textContent=e.message;console.error(e)})
