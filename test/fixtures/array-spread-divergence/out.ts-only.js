var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
var head = [1, 2, 3];
var tail = [6, 7];
function build(extras) {
    return __spreadArray(__spreadArray(__spreadArray([], head, true), [4, 5], false), extras, true);
}
var combined = build(tail);
console.log(combined.join(","));
console.log(combined.length);
