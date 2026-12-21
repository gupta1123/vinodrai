import { wordlist } from '@scure/bip39/wordlists/english.js'

const words = wordlist.filter(word => word.length <= 5)

function randomIndex(limit) {
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= Math.floor(2 ** 32 / limit) * limit)
  return buffer[0] % limit
}

export function passphrase() {
  const phrase = Array.from({ length: 4 }, () => {
    const word = words[randomIndex(words.length)]
    return word[0].toUpperCase() + word.slice(1)
  }).join('')
  return phrase + '@' + String(randomIndex(10000)).padStart(4, '0')
}
