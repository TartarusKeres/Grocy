// Owner WP: P5-01
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { loginAction } from "./login-action";

export interface LoginFormProps {
  /** `?invalid=true`: the last login attempt failed. */
  readonly invalid: boolean;
}

/**
 * Legacy `views/login.blade.php`: Username, Password, "Remember Me", OK. Enter in either input
 * submits the form; Username is focused on load (`login.js`).
 */
export function LoginForm({ invalid }: LoginFormProps) {
  return (
    <form action={loginAction} id="login-form" className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          autoFocus
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password_input">Password</Label>
        <Input
          id="password_input"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={invalid ? "login-error" : undefined}
          aria-invalid={invalid || undefined}
        />
        {invalid ? (
          <p id="login-error" role="alert" className="text-sm text-destructive">
            Invalid credentials, please try again
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="remember_me" name="remember_me" value="on" />
        <Label htmlFor="remember_me">Remember Me</Label>
      </div>
      <div>
        <Button id="login-button" type="submit">
          OK
        </Button>
      </div>
    </form>
  );
}
