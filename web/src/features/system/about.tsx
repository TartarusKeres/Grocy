// Owner WP: P5-01
import { HeartIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatTimeago } from "@/lib/format";

import { ChangelogList, type ChangelogEntry } from "./changelog";

/** The system info rows of the About page (`ApplicationService::GetSystemInfo`). */
export interface AboutSystemInfo {
  readonly version: string;
  readonly release_date: string;
  /** Node.js version (legacy row: PHP Version). */
  readonly node_version: string;
  /** MongoDB server version (legacy row: SQLite Version). */
  readonly mongodb_version: string;
  readonly db_version: number;
  readonly os: string;
  readonly client: string;
}

export interface AboutProps {
  readonly systemInfo: AboutSystemInfo;
  readonly changelog: readonly ChangelogEntry[];
  readonly newestReleaseNumber: number;
  readonly now: Date;
  /** `?tab=changelog` opens the Changelog tab. */
  readonly tab: "system-info" | "changelog";
}

/** Legacy `views/about.blade.php`: tabs "System info" and "Changelog". */
export function About({ systemInfo, changelog, newestReleaseNumber, now, tab }: AboutProps) {
  const released = formatTimeago(systemInfo.release_date, now, { dateOnly: true });
  const rows: readonly (readonly [string, ReactNode])[] = [
    ["Version", <code key="v">{systemInfo.version}</code>],
    [
      "Released on",
      <span key="r">
        <code>{systemInfo.release_date}</code>{" "}
        <time dateTime={systemInfo.release_date} className="text-muted-foreground">
          {released.relative}
        </time>
      </span>,
    ],
    ["Node.js Version", <code key="n">{systemInfo.node_version}</code>],
    ["MongoDB Version", <code key="m">{systemInfo.mongodb_version}</code>],
    ["Database Version", <code key="d">{systemInfo.db_version}</code>],
    ["OS", <code key="o">{systemInfo.os}</code>],
    ["Client", <code key="c">{systemInfo.client}</code>],
  ];
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-3 text-center">
      <h1 className="text-2xl font-medium tracking-tight">About Grocy</h1>
      <Separator />
      <Tabs defaultValue={tab} className="items-center">
        <TabsList>
          <TabsTrigger value="system-info">System info</TabsTrigger>
          <TabsTrigger value="changelog">Changelog</TabsTrigger>
        </TabsList>
        <TabsContent value="system-info" className="grid w-full justify-items-center gap-4 pt-2">
          <table className="text-left text-sm">
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row" className="px-2 py-1 text-right font-normal">
                    {label}
                  </th>
                  <td className="px-2 py-1 break-all">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid w-full justify-items-center gap-1 border-t pt-3">
            <p>Do you find Grocy useful?</p>
            <Button asChild size="sm">
              <a href="https://grocy.info/#say-thanks" target="_blank" rel="noopener noreferrer">
                Say thanks <HeartIcon aria-hidden="true" />
              </a>
            </Button>
          </div>
        </TabsContent>
        <TabsContent value="changelog" className="w-full pt-2">
          <ChangelogList items={changelog} newestReleaseNumber={newestReleaseNumber} now={now} />
        </TabsContent>
      </Tabs>
      <p className="border-t pt-3 text-xs text-muted-foreground">
        <a
          href="https://grocy.info"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline underline-offset-2"
        >
          Grocy
        </a>{" "}
        is a hobby project by{" "}
        <a
          href="https://berrnd.de"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline underline-offset-2"
        >
          Bernd Bestel
        </a>
        <br />
        Created with passion since 2017
        <br />
        Life runs on Code
      </p>
    </div>
  );
}
