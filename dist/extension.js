"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/extension.ts
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(extension_exports);
var vscode2 = __toESM(require("vscode"));
var import_crypto = require("crypto");

// src/logger.ts
var fs = __toESM(require("fs"));
var os = __toESM(require("os"));
var path = __toESM(require("path"));
function getLocalDateString() {
  const now = /* @__PURE__ */ new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
var Logger = class {
  constructor() {
    this.baseDir = path.join(os.homedir(), ".dailyping", "logs");
    fs.mkdirSync(this.baseDir, { recursive: true });
  }
  getLogPath() {
    return path.join(this.baseDir, `${getLocalDateString()}.jsonl`);
  }
  log(event) {
    const line = JSON.stringify(event) + "\n";
    fs.appendFile(this.getLogPath(), line, (err) => {
      if (err) {
        console.error("[dailyPing] Failed to write log:", err.message);
      }
    });
  }
};

// src/idleDetector.ts
var IdleDetector = class {
  constructor(logger, sessionId) {
    this.logger = logger;
    this.sessionId = sessionId;
    this.IDLE_THRESHOLD_MS = 5 * 60 * 1e3;
    // 5 minutes
    this.timer = null;
    this.lastActivityAt = Date.now();
    this.isPaused = false;
    this.scheduleIdleCheck();
  }
  recordActivity() {
    if (this.isPaused) {
      const idleDurationSeconds = Math.round((Date.now() - this.lastActivityAt) / 1e3);
      this.isPaused = false;
      this.logger.log({
        type: "session_resume",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        sessionId: this.sessionId,
        idleDurationSeconds
      });
    }
    this.lastActivityAt = Date.now();
    this.scheduleIdleCheck();
  }
  scheduleIdleCheck() {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.checkIdle(), this.IDLE_THRESHOLD_MS);
  }
  checkIdle() {
    if (Date.now() - this.lastActivityAt >= this.IDLE_THRESHOLD_MS && !this.isPaused) {
      this.isPaused = true;
      this.logger.log({
        type: "session_pause",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        sessionId: this.sessionId
      });
    }
  }
  dispose() {
    if (this.timer) {
      clearTimeout(this.timer);
    }
  }
};

// src/eventCollector.ts
var vscode = __toESM(require("vscode"));
function debounce(fn, delayMs) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}
function getFileContext(document) {
  const folder = vscode.workspace.getWorkspaceFolder(document.uri);
  return {
    workspaceName: folder?.name ?? vscode.workspace.name ?? "untitled",
    workspaceRoot: folder?.uri.fsPath ?? "",
    relativePath: folder ? vscode.workspace.asRelativePath(document.uri, false) : document.uri.fsPath
  };
}
function getFileContextFromUri(uri) {
  const folder = vscode.workspace.getWorkspaceFolder(uri);
  return {
    workspaceName: folder?.name ?? vscode.workspace.name ?? "untitled",
    workspaceRoot: folder?.uri.fsPath ?? "",
    relativePath: folder ? vscode.workspace.asRelativePath(uri, false) : uri.fsPath
  };
}
function registerEventListeners(context, logger, idleDetector, sessionId) {
  context.subscriptions.push(
    vscode.workspace.onDidCreateFiles((event) => {
      for (const uri of event.files) {
        if (uri.scheme !== "file") continue;
        idleDetector.recordActivity();
        logger.log({
          type: "file_create",
          timestamp: (/* @__PURE__ */ new Date()).toISOString(),
          sessionId,
          filePath: uri.fsPath,
          language: "",
          ...getFileContextFromUri(uri)
        });
      }
    })
  );
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (doc.uri.scheme !== "file") return;
      idleDetector.recordActivity();
      logger.log({
        type: "file_open",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        sessionId,
        filePath: doc.uri.fsPath,
        language: doc.languageId,
        ...getFileContext(doc)
      });
    })
  );
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (doc.uri.scheme !== "file") return;
      idleDetector.recordActivity();
      logger.log({
        type: "file_save",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        sessionId,
        filePath: doc.uri.fsPath,
        language: doc.languageId,
        ...getFileContext(doc)
      });
    })
  );
  const pendingChangeCounts = /* @__PURE__ */ new Map();
  const flushChange = debounce((doc, changeCount) => {
    if (doc.uri.scheme !== "file") return;
    logger.log({
      type: "file_change",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      sessionId,
      filePath: doc.uri.fsPath,
      language: doc.languageId,
      changeCount,
      ...getFileContext(doc)
    });
    pendingChangeCounts.delete(doc.uri.fsPath);
  }, 2e3);
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.scheme !== "file" || event.contentChanges.length === 0) return;
      idleDetector.recordActivity();
      const filePath = event.document.uri.fsPath;
      const current = pendingChangeCounts.get(filePath) ?? 0;
      pendingChangeCounts.set(filePath, current + event.contentChanges.length);
      flushChange(event.document, pendingChangeCounts.get(filePath));
    })
  );
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders((event) => {
      idleDetector.recordActivity();
      logger.log({
        type: "workspace_change",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        sessionId,
        added: event.added.map((f) => f.uri.fsPath),
        removed: event.removed.map((f) => f.uri.fsPath)
      });
    })
  );
}

// src/extension.ts
function activate(context) {
  const sessionId = (0, import_crypto.randomUUID)();
  const logger = new Logger();
  const idleDetector = new IdleDetector(logger, sessionId);
  logger.log({ type: "session_start", timestamp: (/* @__PURE__ */ new Date()).toISOString(), sessionId });
  registerEventListeners(context, logger, idleDetector, sessionId);
  context.subscriptions.push(
    vscode2.commands.registerCommand("dailyping.openDashboard", () => {
      vscode2.env.openExternal(vscode2.Uri.parse("http://localhost:3847"));
    })
  );
  context.subscriptions.push(
    vscode2.commands.registerCommand("dailyping.showStatus", () => {
      vscode2.window.showInformationMessage(
        "dailyPing is tracking your activity. Open the dashboard at http://localhost:3847"
      );
    })
  );
  context.subscriptions.push({
    dispose() {
      idleDetector.dispose();
      logger.log({ type: "session_end", timestamp: (/* @__PURE__ */ new Date()).toISOString(), sessionId });
    }
  });
}
function deactivate() {
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate,
  deactivate
});
//# sourceMappingURL=extension.js.map
