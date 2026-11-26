// join truthy class names
export const cx = (...names) => names.filter(Boolean).join(" ");

// shell-escape a path the way terminals do on drop; non-ASCII letters stay as they are
export const escapePath = (p) => p.replace(/([\s'"()&;$`\\!*?<>|#~{}[\]])/g, "\\$1");

export const randomItem = (list) => list[Math.floor(Math.random() * list.length)];
