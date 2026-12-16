/**
 * Sample Lesson Transcript Object for Testing
 *
 * This matches the ILessonTranscript type from @repo/shared/types/model.types.ts
 * and can be directly inserted into MongoDB via LessonTranscriptModel.
 *
 * Usage:
 *   import LessonTranscript from '@repo/shared/models/Course/LessonTranscriptModel';
 *   await LessonTranscript.create(sampleLessonTranscript);
 *
 * Or insert directly via MongoDB shell:
 *   db.lessontranscripts.insertOne(sampleLessonTranscript);
 */

import { CourseTranscriptStatus } from '../src/models/Course/Enums';

// ============================================================================
// SAMPLE LESSON TRANSCRIPT DATA
// ============================================================================

/**
 * Sample transcript for a lesson about "Variables and Data Types" in a JavaScript course
 * Duration: ~10 minutes (600 seconds)
 */
export const sampleLessonTranscript = {
  // These should be valid ObjectId strings from your existing Course and Lesson documents
  // Replace with actual IDs from your database
  courseId: '65a1b2c3d4e5f6789012345',  // Example: "Modern JavaScript from Scratch" course
  lessonId: '65a1b2c3d4e5f6789012346',   // Example: "Variables and Data Types" lesson

  // Full lesson transcript (complete text)
  lessonTranscript: `Welcome to the first lesson of Modern JavaScript from Scratch. Today we're going to learn about variables and data types in JavaScript.

Let's start with variables. In JavaScript, we have three ways to declare variables: var, let, and const.

The var keyword is the oldest way to declare variables, introduced in the very first version of JavaScript. Variables declared with var are function-scoped, which means they're available throughout the entire function where they're declared. However, var has some quirks that can lead to bugs, like hoisting.

Hoisting is a JavaScript mechanism where variable declarations are moved to the top of their scope during compilation. With var, this means you can use a variable before you declare it, but it will be undefined until the assignment line runs.

Now let's talk about let and const, which were introduced in ES6 (ES2015). These are block-scoped, meaning they're only available within the curly braces where they're defined. This is more intuitive and prevents many common bugs.

The key difference between let and const is that let allows you to reassign the variable later, while const creates a constant reference that cannot be reassigned. However, const doesn't make the value immutable - if you assign an object or array to a const variable, you can still modify its contents.

Now let's discuss data types. JavaScript has eight data types divided into two categories: primitive types and object types.

The seven primitive types are: string, number, bigint, boolean, undefined, null, and symbol. These are immutable values that represent single values.

String represents text data. You can create strings using single quotes, double quotes, or backticks. Backticks create template literals, which allow you to embed expressions using dollar sign curly braces syntax.

Number represents both integers and floating-point numbers. JavaScript also has special numeric values: Infinity, negative Infinity, and NaN (Not a Number).

BigInt is a newer type that allows you to work with arbitrarily large integers, beyond the safe integer limit of regular numbers.

Boolean represents true or false values, used for logical operations.

Undefined means a variable has been declared but not assigned a value yet.

Null represents the intentional absence of any value. It's a primitive value that you assign to indicate "no value."

Symbol is a unique and immutable primitive value, often used as object property keys to avoid collisions.

The eighth type is Object, which represents collections of data and more complex entities. Objects include plain objects, arrays, functions, dates, and many built-in types.

Type coercion is when JavaScript automatically converts values from one type to another. This happens in many situations, like when using the plus operator with a string and a number, or in conditional statements. Understanding coercion helps you avoid unexpected behavior.

Let's look at some examples. If you add a string and a number, JavaScript converts the number to a string and concatenates them. If you use other arithmetic operators like minus, JavaScript converts the string to a number.

The typeof operator helps you check the type of a value at runtime. It returns a string indicating the type. Note that typeof null returns "object" - this is a known quirk in JavaScript that's been there since the beginning.

Finally, let's talk about the difference between primitive and reference types. Primitives are copied by value, meaning when you assign a primitive to a new variable, you get an independent copy. Objects are copied by reference, meaning multiple variables can point to the same object in memory.

That's the foundation of variables and data types in JavaScript. In the next lesson, we'll dive deeper into functions and scope.`,

  // Preview transcript (first ~2 minutes for free preview)
  lessonPreviewTranscript: `Welcome to the first lesson of Modern JavaScript from Scratch. Today we're going to learn about variables and data types in JavaScript.

Let's start with variables. In JavaScript, we have three ways to declare variables: var, let, and const.

The var keyword is the oldest way to declare variables. Variables declared with var are function-scoped, which means they're available throughout the entire function where they're declared. However, var has some quirks that can lead to bugs, like hoisting.

Hoisting is a JavaScript mechanism where variable declarations are moved to the top of their scope during compilation.

Now let's talk about let and const, which were introduced in ES6. These are block-scoped, meaning they're only available within the curly braces where they're defined.

The key difference between let and const is that let allows you to reassign the variable later, while const creates a constant reference that cannot be reassigned.`,

  // Detailed segments with timestamps for the full lesson
  lessonSegments: [
    { start: 0, end: 15, text: "Welcome to the first lesson of Modern JavaScript from Scratch. Today we're going to learn about variables and data types in JavaScript." },
    { start: 15, end: 35, text: "Let's start with variables. In JavaScript, we have three ways to declare variables: var, let, and const." },
    { start: 35, end: 65, text: "The var keyword is the oldest way to declare variables, introduced in the very first version of JavaScript. Variables declared with var are function-scoped, which means they're available throughout the entire function where they're declared. However, var has some quirks that can lead to bugs, like hoisting." },
    { start: 65, end: 100, text: "Hoisting is a JavaScript mechanism where variable declarations are moved to the top of their scope during compilation. With var, this means you can use a variable before you declare it, but it will be undefined until the assignment line runs." },
    { start: 100, end: 140, text: "Now let's talk about let and const, which were introduced in ES6 (ES2015). These are block-scoped, meaning they're only available within the curly braces where they're defined. This is more intuitive and prevents many common bugs." },
    { start: 140, end: 180, text: "The key difference between let and const is that let allows you to reassign the variable later, while const creates a constant reference that cannot be reassigned. However, const doesn't make the value immutable - if you assign an object or array to a const variable, you can still modify its contents." },
    { start: 180, end: 220, text: "Now let's discuss data types. JavaScript has eight data types divided into two categories: primitive types and object types." },
    { start: 220, end: 260, text: "The seven primitive types are: string, number, bigint, boolean, undefined, null, and symbol. These are immutable values that represent single values." },
    { start: 260, end: 300, text: "String represents text data. You can create strings using single quotes, double quotes, or backticks. Backticks create template literals, which allow you to embed expressions using dollar sign curly braces syntax." },
    { start: 300, end: 340, text: "Number represents both integers and floating-point numbers. JavaScript also has special numeric values: Infinity, negative Infinity, and NaN (Not a Number)." },
    { start: 340, end: 370, text: "BigInt is a newer type that allows you to work with arbitrarily large integers, beyond the safe integer limit of regular numbers." },
    { start: 370, end: 400, text: "Boolean represents true or false values, used for logical operations. Undefined means a variable has been declared but not assigned a value yet." },
    { start: 400, end: 435, text: "Null represents the intentional absence of any value. It's a primitive value that you assign to indicate no value. Symbol is a unique and immutable primitive value, often used as object property keys to avoid collisions." },
    { start: 435, end: 480, text: "The eighth type is Object, which represents collections of data and more complex entities. Objects include plain objects, arrays, functions, dates, and many built-in types." },
    { start: 480, end: 520, text: "Type coercion is when JavaScript automatically converts values from one type to another. This happens in many situations, like when using the plus operator with a string and a number, or in conditional statements." },
    { start: 520, end: 560, text: "Let's look at some examples. If you add a string and a number, JavaScript converts the number to a string and concatenates them. If you use other arithmetic operators like minus, JavaScript converts the string to a number." },
    { start: 560, end: 595, text: "The typeof operator helps you check the type of a value at runtime. It returns a string indicating the type. Note that typeof null returns object - this is a known quirk in JavaScript that's been there since the beginning." },
    { start: 595, end: 600, text: "Finally, let's talk about the difference between primitive and reference types. Primitives are copied by value, meaning when you assign a primitive to a new variable, you get an independent copy. Objects are copied by reference, meaning multiple variables can point to the same object in memory." },
  ],

  // Preview segments (first 2 minutes)
  lessonPreviewSegments: [
    { start: 0, end: 15, text: "Welcome to the first lesson of Modern JavaScript from Scratch. Today we're going to learn about variables and data types in JavaScript." },
    { start: 15, end: 35, text: "Let's start with variables. In JavaScript, we have three ways to declare variables: var, let, and const." },
    { start: 35, end: 65, text: "The var keyword is the oldest way to declare variables. Variables declared with var are function-scoped, which means they're available throughout the entire function where they're declared. However, var has some quirks that can lead to bugs, like hoisting." },
    { start: 65, end: 100, text: "Hoisting is a JavaScript mechanism where variable declarations are moved to the top of their scope during compilation." },
    { start: 100, end: 140, text: "Now let's talk about let and const, which were introduced in ES6. These are block-scoped, meaning they're only available within the curly braces where they're defined." },
    { start: 140, end: 180, text: "The key difference between let and const is that let allows you to reassign the variable later, while const creates a constant reference that cannot be reassigned." },
  ],

  // Transcript status - use 'ready' for testing, 'processing' if you want to test the processing flow
  status: CourseTranscriptStatus.Ready, // 'processing' | 'ready' | 'failed'
};

// ============================================================================
// ADDITIONAL SAMPLE TRANSCRIPTS FOR DIFFERENT LESSONS
// ============================================================================

/**
 * Sample transcript for "Functions and Scope" lesson
 * Duration: ~15 minutes (900 seconds)
 */
export const sampleLessonTranscript2 = {
  courseId: '65a1b2c3d4e5f6789012345',  // Same course
  lessonId: '65a1b2c3d4e5f6789012347',   // Different lesson: "Functions and Scope"

  lessonTranscript: `Welcome to lesson two: Functions and Scope. In this lesson, we'll explore how functions work in JavaScript and understand the concept of scope.

A function is a reusable block of code that performs a specific task. Functions allow you to write code once and use it multiple times throughout your program.

There are several ways to define functions in JavaScript. The most common are function declarations, function expressions, and arrow functions.

A function declaration starts with the function keyword, followed by a name, parentheses for parameters, and curly braces for the body. Function declarations are hoisted, meaning you can call them before they're defined in your code.

A function expression assigns a function to a variable. These are not hoisted, so you must define them before calling them. You can use named function expressions for better debugging.

Arrow functions, introduced in ES6, provide a more concise syntax. They use the arrow token (equals greater-than) and have implicit return for single expressions. Arrow functions don't have their own this binding - they inherit this from the enclosing scope.

Now let's talk about parameters and arguments. Parameters are the names listed in the function definition, while arguments are the actual values passed when calling the function. JavaScript functions can accept any number of arguments, regardless of how many parameters are defined.

Default parameters allow you to specify fallback values if an argument is not provided or is undefined. Rest parameters collect multiple arguments into an array using the three-dots syntax.

The arguments object is an array-like object available in all non-arrow functions that contains all arguments passed to the function. However, it's generally better to use rest parameters in modern JavaScript.

Scope determines where variables are accessible in your code. JavaScript has global scope, function scope, and block scope.

Variables declared outside any function have global scope and are accessible everywhere. Variables declared with var inside a function have function scope. Variables declared with let or const have block scope, limited to the nearest curly braces.

Lexical scoping means that a function's scope is determined by where it's written in the code, not where it's called. Inner functions have access to variables in their outer functions - this is called closure.

A closure is a function that remembers the variables from its surrounding scope even after the outer function has finished executing. Closures are powerful and enable patterns like data privacy and function factories.

The this keyword refers to the object that's executing the current function. Its value depends on how the function is called: as a method, as a regular function, with call/apply/bind, or as a constructor. Arrow functions don't have their own this.

Higher-order functions are functions that take other functions as arguments or return functions. Common examples include map, filter, reduce, and forEach for arrays. These enable functional programming patterns.

Callback functions are functions passed as arguments to other functions. They're essential for asynchronous operations like event handlers, setTimeout, and promises.

That's functions and scope in a nutshell. Practice writing functions and experimenting with scope to build intuition.`,

  lessonPreviewTranscript: `Welcome to lesson two: Functions and Scope. In this lesson, we'll explore how functions work in JavaScript and understand the concept of scope.

A function is a reusable block of code that performs a specific task. Functions allow you to write code once and use it multiple times throughout your program.

There are several ways to define functions in JavaScript. The most common are function declarations, function expressions, and arrow functions.`,

  lessonSegments: [
    { start: 0, end: 20, text: "Welcome to lesson two: Functions and Scope. In this lesson, we'll explore how functions work in JavaScript and understand the concept of scope." },
    { start: 20, end: 50, text: "A function is a reusable block of code that performs a specific task. Functions allow you to write code once and use it multiple times throughout your program." },
    { start: 50, end: 100, text: "There are several ways to define functions in JavaScript. The most common are function declarations, function expressions, and arrow functions." },
    { start: 100, end: 160, text: "A function declaration starts with the function keyword, followed by a name, parentheses for parameters, and curly braces for the body. Function declarations are hoisted, meaning you can call them before they're defined in your code." },
    { start: 160, end: 220, text: "A function expression assigns a function to a variable. These are not hoisted, so you must define them before calling them. You can use named function expressions for better debugging." },
    { start: 220, end: 280, text: "Arrow functions, introduced in ES6, provide a more concise syntax. They use the arrow token and have implicit return for single expressions. Arrow functions don't have their own this binding - they inherit this from the enclosing scope." },
    { start: 280, end: 340, text: "Now let's talk about parameters and arguments. Parameters are the names listed in the function definition, while arguments are the actual values passed when calling the function." },
    { start: 340, end: 400, text: "Default parameters allow you to specify fallback values if an argument is not provided or is undefined. Rest parameters collect multiple arguments into an array using the three-dots syntax." },
    { start: 400, end: 460, text: "The arguments object is an array-like object available in all non-arrow functions that contains all arguments passed to the function." },
    { start: 460, end: 520, text: "Scope determines where variables are accessible in your code. JavaScript has global scope, function scope, and block scope." },
    { start: 520, end: 580, text: "Variables declared outside any function have global scope and are accessible everywhere. Variables declared with var inside a function have function scope. Variables declared with let or const have block scope." },
    { start: 580, end: 640, text: "Lexical scoping means that a function's scope is determined by where it's written in the code, not where it's called. Inner functions have access to variables in their outer functions - this is called closure." },
    { start: 640, end: 700, text: "A closure is a function that remembers the variables from its surrounding scope even after the outer function has finished executing. Closures are powerful and enable patterns like data privacy and function factories." },
    { start: 700, end: 760, text: "The this keyword refers to the object that's executing the current function. Its value depends on how the function is called: as a method, as a regular function, with call/apply/bind, or as a constructor." },
    { start: 760, end: 820, text: "Higher-order functions are functions that take other functions as arguments or return functions. Common examples include map, filter, reduce, and forEach for arrays." },
    { start: 820, end: 880, text: "Callback functions are functions passed as arguments to other functions. They're essential for asynchronous operations like event handlers, setTimeout, and promises." },
    { start: 880, end: 900, text: "That's functions and scope in a nutshell. Practice writing functions and experimenting with scope to build intuition." },
  ],

  lessonPreviewSegments: [
    { start: 0, end: 20, text: "Welcome to lesson two: Functions and Scope. In this lesson, we'll explore how functions work in JavaScript and understand the concept of scope." },
    { start: 20, end: 50, text: "A function is a reusable block of code that performs a specific task. Functions allow you to write code once and use it multiple times throughout your program." },
    { start: 50, end: 100, text: "There are several ways to define functions in JavaScript. The most common are function declarations, function expressions, and arrow functions." },
  ],

  status: CourseTranscriptStatus.Ready,
};

/**
 * Sample transcript for "Promises Deep Dive" lesson
 * Duration: ~20 minutes (1200 seconds)
 */
export const sampleLessonTranscript3 = {
  courseId: '65a1b2c3d4e5f6789012345',
  lessonId: '65a1b2c3d4e5f6789012348',

  lessonTranscript: `Welcome to lesson three: Promises Deep Dive. Promises are a fundamental part of modern JavaScript for handling asynchronous operations.

A Promise represents the eventual completion or failure of an asynchronous operation. It's an object that serves as a placeholder for a value that will be available in the future.

Promises have three states: pending, fulfilled, and rejected. When a promise is created, it starts in the pending state. It can then transition to fulfilled (with a value) or rejected (with a reason/error).

You create a promise using the Promise constructor, which takes an executor function with two parameters: resolve and reject. The executor runs immediately and calls resolve when the operation succeeds or reject when it fails.

The then method is used to handle fulfilled promises. It takes a callback that receives the resolved value. The catch method handles rejected promises. It takes a callback that receives the rejection reason.

You can chain then calls to create a sequence of asynchronous operations. Each then returns a new promise, allowing you to chain them. The value returned from one then becomes the input to the next.

Promise.all takes an array of promises and returns a new promise that resolves when all input promises resolve, or rejects if any reject. Promise.allSettled waits for all promises to settle, regardless of outcome.

Promise.race returns a promise that settles as soon as any input promise settles. Promise.any returns the first fulfilled promise, rejecting only if all promises reject.

Error handling in promise chains: if any promise in the chain rejects, control jumps to the nearest catch. You can have multiple catch handlers at different levels. Unhandled promise rejections can crash Node.js processes.

Async/await is syntactic sugar over promises that makes asynchronous code look synchronous. An async function always returns a promise. The await keyword pauses execution until the promise settles.

Error handling with try/catch works naturally with await. You can use Promise.all with await for parallel execution, or await promises sequentially for dependent operations.

Microtasks and the event loop: promise callbacks run as microtasks, which execute after the current macrotask but before the next macrotask. This affects the order of execution in complex async scenarios.

That covers the essentials of promises. They're the foundation of async JavaScript and understanding them deeply will make you a better developer.`,

  lessonPreviewTranscript: `Welcome to lesson three: Promises Deep Dive. Promises are a fundamental part of modern JavaScript for handling asynchronous operations.

A Promise represents the eventual completion or failure of an asynchronous operation. It's an object that serves as a placeholder for a value that will be available in the future.

Promises have three states: pending, fulfilled, and rejected.`,

  lessonSegments: [
    { start: 0, end: 25, text: "Welcome to lesson three: Promises Deep Dive. Promises are a fundamental part of modern JavaScript for handling asynchronous operations." },
    { start: 25, end: 65, text: "A Promise represents the eventual completion or failure of an asynchronous operation. It's an object that serves as a placeholder for a value that will be available in the future." },
    { start: 65, end: 110, text: "Promises have three states: pending, fulfilled, and rejected. When a promise is created, it starts in the pending state. It can then transition to fulfilled with a value or rejected with a reason/error." },
    { start: 110, end: 170, text: "You create a promise using the Promise constructor, which takes an executor function with two parameters: resolve and reject. The executor runs immediately and calls resolve when the operation succeeds or reject when it fails." },
    { start: 170, end: 230, text: "The then method is used to handle fulfilled promises. It takes a callback that receives the resolved value. The catch method handles rejected promises. It takes a callback that receives the rejection reason." },
    { start: 230, end: 290, text: "You can chain then calls to create a sequence of asynchronous operations. Each then returns a new promise, allowing you to chain them. The value returned from one then becomes the input to the next." },
    { start: 290, end: 350, text: "Promise.all takes an array of promises and returns a new promise that resolves when all input promises resolve, or rejects if any reject. Promise.allSettled waits for all promises to settle, regardless of outcome." },
    { start: 350, end: 410, text: "Promise.race returns a promise that settles as soon as any input promise settles. Promise.any returns the first fulfilled promise, rejecting only if all promises reject." },
    { start: 410, end: 470, text: "Error handling in promise chains: if any promise in the chain rejects, control jumps to the nearest catch. You can have multiple catch handlers at different levels." },
    { start: 470, end: 530, text: "Async/await is syntactic sugar over promises that makes asynchronous code look synchronous. An async function always returns a promise. The await keyword pauses execution until the promise settles." },
    { start: 530, end: 590, text: "Error handling with try/catch works naturally with await. You can use Promise.all with await for parallel execution, or await promises sequentially for dependent operations." },
    { start: 590, end: 650, text: "Microtasks and the event loop: promise callbacks run as microtasks, which execute after the current macrotask but before the next macrotask." },
    { start: 650, end: 710, text: "This affects the order of execution in complex async scenarios. Understanding the microtask queue is crucial for debugging async code." },
    { start: 710, end: 770, text: "Promise.resolve and Promise.reject create already-settled promises. Promise.resolve wraps any value in a resolved promise, useful for normalizing values." },
    { start: 770, end: 830, text: "The finally method runs a callback when the promise settles, regardless of whether it was fulfilled or rejected. It's useful for cleanup logic." },
    { start: 830, end: 890, text: "Common patterns: sequential execution with await in a loop, parallel execution with Promise.all, and race conditions with Promise.race." },
    { start: 890, end: 950, text: "Promise chaining pitfalls: forgetting to return promises in then callbacks, not handling errors, and creating unnecessary promise wrappers." },
    { start: 950, end: 1010, text: "Debugging promises: using browser dev tools, console.log in then/catch, and understanding stack traces in async code." },
    { start: 1010, end: 1070, text: "Performance considerations: promise creation has overhead, microtasks can starve the main loop, and excessive chaining can impact readability." },
    { start: 1070, end: 1130, text: "Advanced topics: cancellation patterns, retry logic with exponential backoff, and custom promise implementations." },
    { start: 1130, end: 1200, text: "That covers the essentials of promises. They're the foundation of async JavaScript and understanding them deeply will make you a better developer." },
  ],

  lessonPreviewSegments: [
    { start: 0, end: 25, text: "Welcome to lesson three: Promises Deep Dive. Promises are a fundamental part of modern JavaScript for handling asynchronous operations." },
    { start: 25, end: 65, text: "A Promise represents the eventual completion or failure of an asynchronous operation. It's an object that serves as a placeholder for a value that will be available in the future." },
    { start: 65, end: 110, text: "Promises have three states: pending, fulfilled, and rejected. When a promise is created, it starts in the pending state. It can then transition to fulfilled with a value or rejected with a reason/error." },
  ],

  status: CourseTranscriptStatus.Ready,
};

// ============================================================================
// ARRAY OF ALL SAMPLES FOR BULK INSERT
// ============================================================================

export const allSampleLessonTranscripts = [
  sampleLessonTranscript,
  sampleLessonTranscript2,
  sampleLessonTranscript3,
];

// ============================================================================
// MONGODB SHELL INSERT COMMANDS (for direct database insertion)
// ============================================================================

/*
// MongoDB Shell Commands (run in mongosh or MongoDB Compass):

// 1. Insert single transcript:
db.lessontranscripts.insertOne({
  courseId: "65a1b2c3d4e5f6789012345",
  lessonId: "65a1b2c3d4e5f6789012346",
  lessonTranscript: "Welcome to the first lesson...",
  lessonPreviewTranscript: "Welcome to the first lesson...",
  lessonSegments: [
    { start: 0, end: 15, text: "Welcome to the first lesson..." },
    { start: 15, end: 35, text: "Let's start with variables..." }
    // ... more segments
  ],
  lessonPreviewSegments: [
    { start: 0, end: 15, text: "Welcome to the first lesson..." }
    // ... more preview segments
  ],
  status: "ready",
  createdAt: new Date(),
  updatedAt: new Date()
});

// 2. Insert multiple transcripts:
db.lessontranscripts.insertMany([
  { /* transcript 1 *\/ },
  { /* transcript 2 *\/ },
  { /* transcript 3 *\/ }
]);

// 3. Update existing transcript:
db.lessontranscripts.updateOne(
  { courseId: "65a1b2c3d4e5f6789012345", lessonId: "65a1b2c3d4e5f6789012346" },
  {
    $set: {
      lessonTranscript: "Updated transcript...",
      lessonSegments: [/* new segments *\/],
      status: "ready",
      updatedAt: new Date()
    }
  }
);

// 4. Find transcripts for a course:
db.lessontranscripts.find({ courseId: "65a1b2c3d4e5f6789012345" });

// 5. Find transcript for specific lesson:
db.lessontranscripts.findOne({
  courseId: "65a1b2c3d4e5f6789012345",
  lessonId: "65a1b2c3d4e5f6789012346"
});

// 6. Count transcripts:
db.lessontranscripts.countDocuments({ courseId: "65a1b2c3d4e5f6789012345" });

// 7. Delete transcripts for a course:
db.lessontranscripts.deleteMany({ courseId: "65a1b2c3d4e5f6789012345" });
*/

// ============================================================================
// TYPESCRIPT USAGE EXAMPLE
// ============================================================================

/*
import LessonTranscript from '@repo/shared/models/Course/LessonTranscriptModel';
import { sampleLessonTranscript, allSampleLessonTranscripts } from './sample-lesson-transcript';

// Insert single transcript
async function insertSingleTranscript() {
  try {
    const transcript = await LessonTranscript.create(sampleLessonTranscript);
    console.log('Transcript created:', transcript._id);
  } catch (error) {
    if (error.code === 11000) {
      console.log('Transcript already exists for this lesson');
    } else {
      console.error('Error creating transcript:', error);
    }
  }
}

// Insert multiple transcripts
async function insertMultipleTranscripts() {
  try {
    const transcripts = await LessonTranscript.insertMany(allSampleLessonTranscripts);
    console.log(`${transcripts.length} transcripts created`);
  } catch (error) {
    console.error('Error creating transcripts:', error);
  }
}

// Find transcript by course and lesson
async function findTranscript(courseId: string, lessonId: string) {
  const transcript = await LessonTranscript.findOne({ courseId, lessonId });
  return transcript;
}

// Update transcript status
async function updateTranscriptStatus(courseId: string, lessonId: string, status: string) {
  const transcript = await LessonTranscript.findOneAndUpdate(
    { courseId, lessonId },
    { $set: { status, updatedAt: new Date() } },
    { new: true }
  );
  return transcript;
}
*/

export default allSampleLessonTranscripts;