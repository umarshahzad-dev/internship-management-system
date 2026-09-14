#let alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"

#let decode(str) = {
  let clean = str.replace("=", "").replace("\n", "").replace("\r", "")
  let bytes-arr = ()
  let buffer = 0
  let count = 0
  for c in clean.clusters() {
    let val = alphabet.position(c)
    if val != none {
      buffer = buffer * 64 + val
      count += 1
      if count == 4 {
        bytes-arr.push(calc.rem(calc.div-euclid(buffer, 65536), 256))
        bytes-arr.push(calc.rem(calc.div-euclid(buffer, 256), 256))
        bytes-arr.push(calc.rem(buffer, 256))
        buffer = 0
        count = 0
      }
    }
  }
  if count == 3 {
    buffer = buffer * 64
    bytes-arr.push(calc.rem(calc.div-euclid(buffer, 65536), 256))
    bytes-arr.push(calc.rem(calc.div-euclid(buffer, 256), 256))
  } else if count == 2 {
    buffer = buffer * 4096
    bytes-arr.push(calc.rem(calc.div-euclid(buffer, 65536), 256))
  }
  bytes(bytes-arr)
}
