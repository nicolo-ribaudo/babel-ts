const head: number[] = [1, 2, 3];
const tail: number[] = [6, 7];

function build(extras: number[]): number[] {
  return [...head, 4, 5, ...extras];
}

const combined: number[] = build(tail);
console.log(combined.join(","));
console.log(combined.length);
