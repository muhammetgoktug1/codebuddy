// Prints "fullscreen" or "desktop" whenever the active Space (or front app) changes.
// Electron's workArea does not change in full-screen Spaces, so the buddies' floor is decided here.
import AppKit

var last = ""

func check() {
  guard let screen = NSScreen.screens.first else { return }
  let size = screen.frame.size
  let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
  // a normal-layer, screen-wide window reaching the very bottom edge (where the Dock would be) = full-screen app;
  // on notched displays full-screen windows start below the notch, so the top edge is not checked
  let full = windows.contains { w in
    guard (w[kCGWindowLayer as String] as? Int) == 0,
          let b = w[kCGWindowBounds as String] as? [String: CGFloat],
          let x = b["X"], let y = b["Y"], let width = b["Width"], let height = b["Height"] else { return false }
    return x == 0 && width == size.width && y + height == size.height && height > size.height / 2
  }
  let state = full ? "fullscreen" : "desktop"
  if state == last { return }
  last = state
  print(state)
  fflush(stdout)
}

let center = NSWorkspace.shared.notificationCenter
for name in [NSWorkspace.activeSpaceDidChangeNotification, NSWorkspace.didActivateApplicationNotification] {
  center.addObserver(forName: name, object: nil, queue: .main) { _ in
    // windows settle a moment after the Space animation
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { check() }
  }
}
check()
RunLoop.main.run()
