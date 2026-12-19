import axios, { type AxiosResponse } from "axios";
import { logger } from "../logger/logger";

type WorkerJobOptions = {
  baseUrl?: string;
  method?: "post" | "delete";
  timeout?: number;
};
type ChatRequestOptions = {
  baseUrl?: string;
  method?: "post" | "delete" | "put" | "patch";
  timeout?: number;
};
type ChatRequestResult =
  | { ok: true; response: AxiosResponse<unknown> }
  | {
      ok: false;
      error: {
        message: string;
        status: number;
        data: unknown;
        code?: string;
      };
    };

export async function passJobToWorker(
  path: string,
  body: Record<string, unknown>,
  options: WorkerJobOptions = {}
): Promise<AxiosResponse<unknown>> {
  const workerUrl = options.baseUrl ?? process.env.WORKER_URL;
  const internalSecret = process.env.INTERNAL_AUTH_SECRET;
  if (!workerUrl || !internalSecret) {
    throw new Error(
      "WORKER_URL and INTERNAL_AUTH_SECRET must be configured"
    );
  }

  const endpoint = `${workerUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
  const config = {
    headers: { "x-internal-secret": internalSecret },
    timeout: options.timeout ?? 10_000,
  };
  const response =
    options.method === "delete"
      ? await axios.delete(endpoint, { ...config, data: body })
      : await axios.post(endpoint, body, config);

  logger.info("Worker job queued", {
    path,
    status: response.status,
  });
  return response;
}
export async function passRequestToChat(
  path: string,
  body: Record<string, unknown>,
  options: ChatRequestOptions = {}
): Promise<ChatRequestResult> {
  try {
    const chatUrl = options.baseUrl ?? process.env.CHAT_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_AUTH_SECRET;
    if (!chatUrl || !internalSecret) {
      throw new Error(
        "CHAT_URL and INTERNAL_AUTH_SECRET must be configured"
      );
    }

    const endpoint = `${chatUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
    const config = {
      headers: { "x-internal-secret": internalSecret },
      timeout: options.timeout ?? 10_000,
    };
    const response =
      options.method === "delete"
        ? await axios.delete(endpoint, { ...config, data: body })
        : options.method === "put"
          ? await axios.put(endpoint, body, config)
          : options.method === "patch"
            ? await axios.patch(endpoint, body, config)
            : await axios.post(endpoint, body, config);

    logger.info("Chat Request Passed", {
      path,
      status: response.status,
      data: response.data,
    });
    return { ok: true, response };
  } catch (chatRequestError: unknown) {
    const isAxiosError = axios.isAxiosError(chatRequestError);
    const message =
      chatRequestError instanceof Error
        ? chatRequestError.message
        : "Unknown error while sending request to chat service";
    const errorResponse = {
      ok: false as const,
      error: {
        message,
        status: isAxiosError
          ? chatRequestError.response?.status ?? 502
          : 500,
        data: isAxiosError ? chatRequestError.response?.data : undefined,
        code: isAxiosError ? chatRequestError.code : undefined,
      },
    };

    logger.error("Chat Request Failed", {
      path,
      ...errorResponse.error,
      error: chatRequestError,
    });
    return errorResponse;
  }
}

