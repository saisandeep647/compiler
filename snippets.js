export const SNIPPETS = [
  {
    id: 'bubble-sort-js',
    title: 'Bubble Sort (1D Array)',
    category: 'Sorting',
    dimension: '1D',
    language: 'javascript',
    tags: ['sort', 'bubble sort', 'swap', 'array', 'loop', 'algorithm'],
    description: 'Repeatedly compares adjacent elements and swaps them until the array is sorted in ascending order.',
    code: `// Bubble Sort Algorithm (Ascending)
const arr = [42, 17, 8, 99, 23];
let swaps = 0;
for (let i = 0; i < arr.length - 1; i++) {
  for (let j = 0; j < arr.length - 1 - i; j++) {
    if (arr[j] > arr[j + 1]) {
      const temp = arr[j];
      arr[j] = arr[j + 1];
      arr[j + 1] = temp;
      swaps = swaps + 1;
      console.log("Swap: " + JSON.stringify(arr));
    }
  }
}
console.log("SORTED=" + JSON.stringify(arr));
console.log("SWAPS=" + swaps);`
  },
  {
    id: 'bubble-sort-py',
    title: 'Bubble Sort (Python)',
    category: 'Sorting',
    dimension: '1D',
    language: 'python',
    tags: ['sort', 'bubble sort', 'python', 'list', 'swap', 'algorithm'],
    description: 'Sorts a Python list in ascending order using nested loops and adjacent swaps.',
    code: `# Bubble Sort in Python
arr = [42, 17, 8, 99, 23]
n = len(arr)
swaps = 0
for i in range(n - 1):
    for j in range(n - 1 - i):
        if arr[j] > arr[j + 1]:
            temp = arr[j]
            arr[j] = arr[j + 1]
            arr[j + 1] = temp
            swaps = swaps + 1
            print(f"Swap {swaps}: {arr}")
print(f"SORTED={arr}")
print(f"SWAPS={swaps}")`
  },
  {
    id: 'selection-sort-js',
    title: 'Selection Sort',
    category: 'Sorting',
    dimension: '1D',
    language: 'javascript',
    tags: ['sort', 'selection sort', 'minimum', 'array', 'loop'],
    description: 'Finds the smallest element in the unsorted region and places it at the front on each pass.',
    code: `// Selection Sort Algorithm
const arr = [29, 10, 14, 37, 13];
for (let i = 0; i < arr.length - 1; i++) {
  let minIdx = i;
  for (let j = i + 1; j < arr.length; j++) {
    if (arr[j] < arr[minIdx]) {
      minIdx = j;
    }
  }
  const temp = arr[i];
  arr[i] = arr[minIdx];
  arr[minIdx] = temp;
  console.log("Pass " + i + ": " + JSON.stringify(arr));
}
console.log("SORTED=" + JSON.stringify(arr));`
  },
  {
    id: 'factorial-js',
    title: 'Recursive Factorial',
    category: 'Recursion',
    dimension: '1D',
    language: 'javascript',
    tags: ['recursion', 'factorial', 'base case', 'math', 'function'],
    description: 'Computes n! by calling itself with n - 1 until reaching the base case n <= 1.',
    code: `// Recursive Factorial
function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  const sub = factorial(n - 1);
  console.log("factorial(" + n + ") = " + n + " * " + sub + " = " + (n * sub));
  return n * sub;
}
const n = 5;
const result = factorial(n);
console.log("FACT(" + n + ")=" + result);`
  },
  {
    id: 'fibonacci-py',
    title: 'Fibonacci Sequence (Iterative)',
    category: 'Recursion',
    dimension: '1D',
    language: 'python',
    tags: ['fibonacci', 'sequence', 'dynamic programming', 'series', 'python'],
    description: 'Builds the Fibonacci sequence iteratively by summing the previous two terms.',
    code: `# Fibonacci Sequence
fib = [0, 1]
n = 7
for i in range(2, n):
    nextVal = fib[i - 1] + fib[i - 2]
    fib.append(nextVal)
    print(f"fib[{i}] = {fib[i - 1]} + {fib[i - 2]} = {nextVal}")
print(f"SERIES={fib}")`
  },
  {
    id: 'fibonacci-js',
    title: 'Recursive Fibonacci',
    category: 'Recursion',
    dimension: '1D',
    language: 'javascript',
    tags: ['recursion', 'fibonacci', 'tree', 'base case', 'math'],
    description: 'Demonstrates classic branching recursion computing the nth Fibonacci number.',
    code: `// Recursive Fibonacci
function fib(n) {
  if (n <= 1) {
    return n;
  }
  return fib(n - 1) + fib(n - 2);
}
const n = 6;
const out = [];
for (let i = 0; i <= n; i++) {
  const val = fib(i);
  out.push(val);
  console.log("fib(" + i + ") = " + val);
}
console.log("FIB_SERIES=" + JSON.stringify(out));`
  },
  {
    id: 'api-fetch-js',
    title: 'REST API GET Call (fetch)',
    category: 'API Calls',
    dimension: '1D',
    language: 'javascript',
    tags: ['api', 'fetch', 'http', 'get', 'json', 'async', 'await', 'rest'],
    description: 'Async/await GET request template with status checking and JSON error handling.',
    code: `// Async REST API GET Request Template
async function fetchUsers(endpoint) {
  try {
    console.log("Requesting: " + endpoint);
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });
    if (!response.ok) {
      throw new Error("HTTP error " + response.status);
    }
    const data = await response.json();
    console.log("Received records:", data.length);
    return data;
  } catch (err) {
    console.error("API request failed:", err.message);
    return [];
  }
}
fetchUsers("https://jsonplaceholder.typicode.com/users");`
  },
  {
    id: 'api-post-js',
    title: 'REST API POST Call (JSON)',
    category: 'API Calls',
    dimension: '1D',
    language: 'javascript',
    tags: ['api', 'fetch', 'http', 'post', 'json', 'payload', 'rest', 'async'],
    description: 'Sends a JSON payload via POST with Content-Type headers and reads the created response.',
    code: `// Async REST API POST Request Template
async function createItem(url, payload) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error("Request failed: " + res.status);
  }
  const created = await res.json();
  console.log("Created item:", JSON.stringify(created));
  return created;
}
createItem("https://jsonplaceholder.typicode.com/posts", {
  title: "Demo Item",
  body: "Sent from CodeLens Studio",
  userId: 1
});`
  },
  {
    id: 'binary-search-js',
    title: 'Binary Search (Sorted Array)',
    category: 'Searching',
    dimension: '1D',
    language: 'javascript',
    tags: ['search', 'binary search', 'divide and conquer', 'log n', 'array'],
    description: 'Searches a sorted array in O(log n) time by halving the search interval each iteration.',
    code: `// Binary Search Algorithm
const sorted = [5, 12, 19, 27, 34, 48, 63];
const target = 34;
let left = 0;
let right = sorted.length - 1;
let foundIdx = -1;
while (left <= right) {
  const mid = Math.floor((left + right) / 2);
  console.log("Check mid=" + mid + " value=" + sorted[mid]);
  if (sorted[mid] === target) {
    foundIdx = mid;
    break;
  }
  if (sorted[mid] < target) {
    left = mid + 1;
  } else {
    right = mid - 1;
  }
}
console.log("FOUND_AT_INDEX=" + foundIdx);`
  },
  {
    id: 'matrix-2d-sum-js',
    title: '2D Matrix Sum & Diagonal',
    category: '2D & 3D Memory',
    dimension: '2D',
    language: 'javascript',
    tags: ['2d', 'matrix', 'grid', 'rows', 'columns', 'diagonal', 'nested loop'],
    description: 'Traverses a 3×3 2D matrix row-by-row to compute both the main diagonal and total sum.',
    code: `// 2D Matrix Diagonal & Total Sum
const matrix = [
  [10, 20, 30],
  [40, 50, 60],
  [70, 80, 90]
];
let diag = 0;
let sum = 0;
for (let r = 0; r < 3; r++) {
  diag = diag + matrix[r][r];
  for (let c = 0; c < 3; c++) {
    sum = sum + matrix[r][c];
    console.log("matrix[" + r + "][" + c + "]=" + matrix[r][c] + " sum=" + sum);
  }
}
console.log("DIAGONAL=" + diag);
console.log("MATRIX_SUM=" + sum);`
  },
  {
    id: 'matrix-2d-py',
    title: '2D Matrix Traversal (Python)',
    category: '2D & 3D Memory',
    dimension: '2D',
    language: 'python',
    tags: ['2d', 'matrix', 'python', 'grid', 'rows', 'columns', 'sum'],
    description: 'Computes the sum of every element and the main diagonal of a 2D Python matrix.',
    code: `# 2D Matrix Sum & Diagonal
matrix = [
    [10, 20, 30],
    [40, 50, 60],
    [70, 80, 90]
]
diag = 0
total = 0
for r in range(3):
    diag = diag + matrix[r][r]
    for c in range(3):
        total = total + matrix[r][c]
        print(f"matrix[{r}][{c}]={matrix[r][c]} total={total}")
print(f"DIAGONAL={diag}")
print(f"MATRIX_SUM={total}")`
  },
  {
    id: 'matrix-2d-c',
    title: '2D Matrix Sum (C)',
    category: '2D & 3D Memory',
    dimension: '2D',
    language: 'c',
    tags: ['2d', 'matrix', 'c', 'array', 'nested loop', 'sum'],
    description: 'Iterates over a 2×3 integer matrix in C using nested row and column loops.',
    code: `#include <stdio.h>
int main() {
    int matrix[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int sum = 0;
    for (int r = 0; r < 2; r++) {
        for (int c = 0; c < 3; c++) {
            sum = sum + matrix[r][c];
            printf("matrix[%d][%d]=%d sum=%d\\n", r, c, matrix[r][c], sum);
        }
    }
    printf("MATRIX_SUM=%d\\n", sum);
    return 0;
}`
  },
  {
    id: 'cube-3d-js',
    title: '3D Cube Traversal (2×2×2)',
    category: '2D & 3D Memory',
    dimension: '3D',
    language: 'javascript',
    tags: ['3d', 'cube', 'tensor', 'layers', 'rows', 'columns', 'nested loop'],
    description: 'Walks through a 3D cube across layer (z), row (r), and column (c) to accumulate all values.',
    code: `// 3D Cube (2 layers x 2 rows x 2 cols)
const cube = [
  [[1, 2], [3, 4]],
  [[5, 6], [7, 8]]
];
let total = 0;
for (let z = 0; z < 2; z++) {
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      total = total + cube[z][r][c];
      console.log("cube[" + z + "][" + r + "][" + c + "]=" + cube[z][r][c] + " total=" + total);
    }
  }
}
console.log("CUBE_TOTAL=" + total);`
  },
  {
    id: 'cube-3d-py',
    title: '3D Cube Traversal (Python)',
    category: '2D & 3D Memory',
    dimension: '3D',
    language: 'python',
    tags: ['3d', 'cube', 'tensor', 'python', 'layers', 'nested loop'],
    description: 'Sums every element in a 2×2×2 3D Python list with layer, row, and column tracing.',
    code: `# 3D Cube (2 layers x 2 rows x 2 cols)
cube = [
    [[1, 2], [3, 4]],
    [[5, 6], [7, 8]]
]
total = 0
for z in range(2):
    for r in range(2):
        for c in range(2):
            val = cube[z][r][c]
            total = total + val
            print(f"cube[{z}][{r}][{c}]={val} total={total}")
print(f"CUBE_TOTAL={total}")`
  },
  {
    id: 'cube-3d-java',
    title: '3D Cube Traversal (Java)',
    category: '2D & 3D Memory',
    dimension: '3D',
    language: 'java',
    tags: ['3d', 'cube', 'java', 'array', 'layers', 'sum'],
    description: 'Sums a 3D integer array in Java across all z, r, and c coordinates.',
    code: `public class Main {
    public static void main(String[] args) {
        int[][][] cube = {{{1, 2}, {3, 4}}, {{5, 6}, {7, 8}}};
        int total = 0;
        for (int z = 0; z < 2; z++) {
            for (int r = 0; r < 2; r++) {
                for (int c = 0; c < 2; c++) {
                    total = total + cube[z][r][c];
                    System.out.println("cube[" + z + "][" + r + "][" + c + "]=" + cube[z][r][c] + " total=" + total);
                }
            }
        }
        System.out.println("CUBE_TOTAL=" + total);
    }
}`
  },
  {
    id: 'even-odd-filter-py',
    title: 'Even Sum & Odd Counter',
    category: 'Loops & Logic',
    dimension: '1D',
    language: 'python',
    tags: ['if', 'else', 'loop', 'even', 'odd', 'modulo', 'filter', 'python'],
    description: 'Uses modulo arithmetic inside an if/else branch to sum even numbers and count odd numbers.',
    code: `# Filter Even Numbers & Count Odds
nums = [3, 8, 5, 12, 7, 16]
evenSum = 0
oddCount = 0
for i in range(len(nums)):
    if nums[i] % 2 == 0:
        evenSum = evenSum + nums[i]
        print(f"EVEN: {nums[i]} -> evenSum={evenSum}")
    else:
        oddCount = oddCount + 1
        print(f"ODD: {nums[i]} -> oddCount={oddCount}")
print(f"FINAL evenSum={evenSum}, oddCount={oddCount}")`
  },
  {
    id: 'sql-analytics',
    title: 'SQL Table + Filter & Aggregate',
    category: 'Database',
    dimension: '2D',
    language: 'sql',
    tags: ['sql', 'select', 'where', 'order by', 'table', 'database', 'aggregate'],
    description: 'Creates a students table, updates a row, filters by score, and sorts results descending.',
    code: `CREATE TABLE students (id INT, name VARCHAR(50), score INT);
INSERT INTO students VALUES (1, 'Aarav', 91), (2, 'Diya', 85), (3, 'Rohan', 97), (4, 'Maya', 88);
UPDATE students SET score = 93 WHERE name = 'Diya';
SELECT id, name, score FROM students WHERE score >= 88 ORDER BY score DESC LIMIT 4;`
  }
];
