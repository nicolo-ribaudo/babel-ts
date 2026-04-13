var greet = function (name) {
    return "Hello, " + name;
};
var upper = function (s) {
    return s.toUpperCase();
};
var nums = [1, 2, 3];
var doubled = nums.map(function (n) {
    return n * 2;
});
console.log(greet("Alice"));
console.log(upper("bob"));
console.log(doubled.join(","));
