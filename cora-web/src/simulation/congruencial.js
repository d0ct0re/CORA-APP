/** Generador congruencial mixto */
export function generadorCongruencial(n, a = 17, c = 21, m = 100000, x0 = 7) {
  let x = x0
  const nums = []
  for (let i = 0; i < n; i++) {
    x = (a * x + c) % m
    nums.push(x / m)
  }
  return nums
}
