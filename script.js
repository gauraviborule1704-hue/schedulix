const original = [
  { id: 1, start: 10, end: 11, cls: "SY-A", subject: "DSA", teacher: "Patil", room: "301", lab: false },
  { id: 2, start: 11, end: 12, cls: "SY-A", subject: "DBMS Lab", teacher: "Kulkarni", room: "Lab 2", lab: true },
  { id: 3, start: 11, end: 12, cls: "SY-B", subject: "DSA", teacher: "Patil", room: "302", lab: false },
  { id: 4, start: 12, end: 13, cls: "SY-B", subject: "Maths", teacher: "Joshi", room: "302", lab: false }
];

// Demo teacher availability and subjects
const teachers = {
  Joshi: {
    free: [10, 12],
    subjects: ["DSA", "Maths"]
  },
  Deshmukh: {
    free: [11, 13],
    subjects: ["DSA", "DBMS Lab", "Maths"]
  },
  Kulkarni: {
    free: [12, 13],
    subjects: ["DBMS Lab"]
  }
};

// Available rooms
const rooms = {
  "303": {
    free: [10, 13],
    lab: false
  },
  "Lab 1": {
    free: [12, 13],
    lab: true
  }
};

let schedule = original.map(x => ({ ...x }));
let blocks = [];
let changed = new Set();
let unresolved = new Set();

// Format time
function timeLabel(t) {
  return t === 13 ? "1" : String(t);
}

function range(x) {
  return timeLabel(x.start) + "–" + timeLabel(x.end);
}

// Check overlapping times
function overlaps(a, b) {
  return a.start < b.end && b.start < a.end;
}

// Check reported unavailable resources
function blocked(kind, name, slot) {
  return blocks.some(b =>
    b.kind === kind &&
    b.name === name &&
    overlaps(b, slot)
  );
}

// Prevent double bookings
function clash(slot, id) {
  return schedule.some(x =>
    x.id !== id &&
    overlaps(x, slot) &&
    (
      x.teacher === slot.teacher ||
      x.cls === slot.cls ||
      x.room === slot.room
    )
  );
}

// Check resource availability
function available(kind, name, slot) {
  const resource = kind === "teacher"
    ? teachers[name]
    : rooms[name];

  if (!resource) return false;

  return resource.free[0] <= slot.start &&
    resource.free[1] >= slot.end &&
    !blocked(kind, name, slot);
}

// Display timetable
function render() {
  const body = document.getElementById("tableBody");
  body.innerHTML = "";

  [...schedule]
    .sort((a, b) => a.start - b.start || a.id - b.id)
    .forEach(x => {
      const tr = document.createElement("tr");

      if (unresolved.has(x.id)) {
        tr.className = "affected";
      } else if (changed.has(x.id)) {
        tr.className = "changed";
      }

      [range(x), x.cls, x.subject, x.teacher, x.room]
        .forEach((value, i) => {
          const td = document.createElement("td");

          if (i === 1) {
            const span = document.createElement("span");
            span.className = "pill";
            span.textContent = value;
            td.appendChild(span);
          } else {
            td.textContent = value;
          }

          tr.appendChild(td);
        });

      body.appendChild(tr);
    });

  document.getElementById("classCount").textContent =
    schedule.length;

  document.getElementById("changeCount").textContent =
    changed.size;

  document.getElementById("statusCount").textContent =
    unresolved.size;
}

// Fill example message
function example(text) {
  document.getElementById("message").value = text;
}

// Understand common problem messages
function parse(text) {
  const s = text.toLowerCase();

  const names = ["Patil", "Kulkarni", "Joshi", "Deshmukh"];

  const teacher = names.find(name =>
    new RegExp("\\b" + name.toLowerCase() + "\\b").test(s)
  );

  const roomMatch = s.match(
    /\blab\s*(\d+)\b|\b(?:room\s*)?(30[0-9])\b/
  );

  const room = roomMatch
    ? roomMatch[1]
      ? "Lab " + roomMatch[1]
      : roomMatch[2]
    : null;

  if (teacher && room) {
    return {
      error: "Please report one teacher or room at a time."
    };
  }

  if (!teacher && !room) {
    return {
      error: "Please tell me which teacher or room is unavailable."
    };
  }

  let start = 10;
  let end = 13;

  const after = s.match(
    /\b(?:after|post|from|at)\s*(\d{1,2})(?::00)?/
  );

  const before = s.match(
    /\b(?:until|till|before)\s*(\d{1,2})(?::00)?/
  );

  function hour(n) {
    n = Number(n);
    return n === 1 ? 13 : n;
  }

  if (after) start = hour(after[1]);
  if (before) end = hour(before[1]);

  if (start < 10 || start >= 13 ||
      end > 13 || end <= start) {
    return {
      error: "Please use a valid time between 10 AM and 1 PM."
    };
  }

  if (!/\b(absent|leave|unavailable|down|closed|broken|sick|won't|wont|not|busy|occupied|failure)\b/.test(s)) {
    return {
      error: "Describe the issue, such as 'Patil is absent after 11'."
    };
  }

  return {
    kind: teacher ? "teacher" : "room",
    name: teacher || room,
    start,
    end
  };
}

// Find a suitable replacement
function findFix(x) {
  const teacherBad = blocked("teacher", x.teacher, x);
  const roomBad = blocked("room", x.room, x);

  const teacherOptions = teacherBad
    ? Object.keys(teachers).filter(t =>
        available("teacher", t, x) &&
        teachers[t].subjects.includes(x.subject)
      )
    : [x.teacher];

  const roomOptions = roomBad
    ? Object.keys(rooms).filter(r =>
        available("room", r, x) &&
        rooms[r].lab === x.lab
      )
    : [x.room];

  for (const teacher of teacherOptions) {
    for (const room of roomOptions) {
      const candidate = { ...x, teacher, room };

      if (
        !blocked("teacher", teacher, candidate) &&
        !blocked("room", room, candidate) &&
        !clash(candidate, x.id)
      ) {
        return candidate;
      }
    }
  }

  return null;
}

// Create solution cards
function addBox(parent, type, heading, detail) {
  const box = document.createElement("div");
  box.className = "result-box " + type;

  const title = document.createElement("strong");
  title.textContent = heading;

  const p = document.createElement("p");
  p.textContent = detail;

  box.append(title, p);
  parent.appendChild(box);
}

// Main solution function
function solve() {
  const result = document.getElementById("result");

  result.innerHTML = "<h2>Solution desk</h2>";

  const message = document.getElementById("message").value;
  const problem = parse(message);

  if (problem.error) {
    addBox(
      result,
      "warn",
      "Clarification needed",
      problem.error
    );
    return;
  }

  blocks.push(problem);

  const affected = schedule.filter(x =>
    blocked("teacher", x.teacher, x) ||
    blocked("room", x.room, x)
  );

  const notices = [];

  if (!affected.length) {
    addBox(
      result,
      "good",
      "No affected lectures",
      "The resource has no lectures during this period."
    );
  }

  affected.forEach(x => {
    const fix = findFix(x);

    if (fix) {
      const oldTeacher = x.teacher;
      const oldRoom = x.room;

      Object.assign(x, fix);

      changed.add(x.id);
      unresolved.delete(x.id);

      const reasons = [];

      if (oldTeacher !== x.teacher) {
        reasons.push(
          x.teacher + " is available and can teach " + x.subject + "."
        );
      }

      if (oldRoom !== x.room) {
        reasons.push(
          x.room + " is available and suitable for this lecture."
        );
      }

      reasons.push("No timetable clashes found.");

      addBox(
        result,
        "good",
        "✓ " + x.cls + " · " + range(x),
        x.subject + " → " + x.teacher + ", " +
        x.room + ". " + reasons.join(" ")
      );

      notices.push(
        x.cls + ": Your " + x.subject +
        " lecture from " + range(x) +
        " will be conducted by " + x.teacher +
        " in " + x.room + "."
      );

    } else {
      unresolved.add(x.id);

      addBox(
        result,
        "warn",
        "Needs attention · " + x.cls,
        x.subject + " at " + range(x) +
        " has no available suitable replacement."
      );

      notices.push(
        x.cls + ": Your " + x.subject +
        " lecture at " + range(x) +
        " is awaiting a new arrangement."
      );
    }
  });

  // Generate student notice
  if (notices.length) {
    const heading = document.createElement("h2");
    heading.textContent = "Student notice";
    result.appendChild(heading);

    const box = document.createElement("div");
    box.className = "result-box notice";
    box.textContent = notices.join("\n\n");
    result.appendChild(box);

    const copy = document.createElement("button");
    copy.className = "secondary";
    copy.textContent = "Copy notice";

    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(
          notices.join("\n\n")
        );
        copy.textContent = "Copied ✓";
      } catch {
        const selection = window.getSelection();
        const r = document.createRange();

        r.selectNodeContents(box);
        selection.removeAllRanges();
        selection.addRange(r);

        copy.textContent = "Press Ctrl+C";
      }
    };

    result.appendChild(copy);
  }

  render();
}

// Reset website
function resetAll() {
  schedule = original.map(x => ({ ...x }));
  blocks = [];
  changed.clear();
  unresolved.clear();

  document.getElementById("message").value = "";

  document.getElementById("result").innerHTML =
    '<h2>Solution desk</h2>' +
    '<div class="result-box">Demo reset.</div>';

  render();
}

// Start website
render();