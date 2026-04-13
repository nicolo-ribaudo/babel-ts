type Greeter = (name: string) => string;

const greet: Greeter = (name) => "Hello, " + name;
const upper = (s: string): string => s.toUpperCase();
const nums: number[] = [1, 2, 3];
const doubled = nums.map((n) => n * 2);

console.log(greet("Alice"));
console.log(upper("bob"));
console.log(doubled.join(","));
