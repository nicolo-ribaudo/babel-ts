interface User {
  name: string;
  age: number;
}

const user: User = { name: "Alice", age: 30 };

function greet(u: User): string {
  return "Hello, " + u.name;
}

console.log(greet(user));
console.log("age=" + user.age);
