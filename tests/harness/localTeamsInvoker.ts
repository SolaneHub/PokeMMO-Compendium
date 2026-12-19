export interface MockResponseResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export type LocalTeamsMiddlewareHandler = (
  req: never,
  res: never,
  next: (err?: unknown) => void
) => void;

export interface InvokeLocalTeamsMiddlewareOptions {
  method: string;
  body?: string | Uint8Array;
  chunks?: readonly (string | Uint8Array)[];
}

interface PassThroughStreamLike {
  method?: string;
  destroyed?: boolean;
  write(chunk: string | Uint8Array): boolean;
  end(data?: string | Uint8Array): void;
}

interface NodeStreamModuleLike {
  PassThrough: new () => PassThroughStreamLike;
}

export async function invokeLocalTeamsMiddleware(
  middleware: LocalTeamsMiddlewareHandler,
  options: InvokeLocalTeamsMiddlewareOptions
): Promise<{ response: MockResponseResult; nextCalled: boolean }> {
  const streamId = "node:stream";
  const { PassThrough } = (await import(
    /* @vite-ignore */ streamId
  )) as NodeStreamModuleLike;

  return new Promise((resolve) => {
    const req = new PassThrough();
    req.method = options.method;

    const headers: Record<string, string> = {};
    let statusCode = 200;
    let body = "";
    let settled = false;

    const finish = (nextCalled: boolean) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve({
        response: { statusCode, headers, body },
        nextCalled,
      });
    };

    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(code: number) {
        statusCode = code;
      },
      setHeader(name: string, value: string | number | readonly string[]) {
        headers[name.toLowerCase()] = String(value);
      },
      end(chunk?: string | Uint8Array) {
        if (chunk !== undefined) {
          body +=
            typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk);
        }
        finish(false);
      },
    };

    const next = () => {
      finish(true);
    };

    middleware(req as never, res as never, next);

    if (options.method === "POST") {
      if (options.chunks) {
        for (const chunk of options.chunks) {
          if (req.destroyed) {
            break;
          }
          req.write(chunk);
        }
        if (!req.destroyed) {
          req.end();
        }
      } else {
        req.end(options.body ?? "");
      }
    }
  });
}
