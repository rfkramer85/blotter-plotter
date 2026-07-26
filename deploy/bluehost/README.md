# Bluehost Static Deploy

Recommended location:

```text
public_html/admin/
```

That makes the app available at:

```text
https://coolboobs.tech/admin/
```

Build locally with:

```bash
VITE_ADMIN_PIN=123456 npm run build:bluehost
```

Replace `123456` with your six-digit admin PIN before building.

Then upload the contents of `dist/` to `public_html/admin/` in Bluehost File Manager or over FTP/SFTP.

Also upload `deploy/bluehost/.htaccess` into the same `public_html/admin/` folder.

The build uses relative asset paths, so it can also be placed in a different folder if needed. Keep `index.html`, `.htaccess`, and the `assets/` folder together in the same directory.

For stronger protection than the in-app PIN, enable Bluehost Directory Privacy or password-protect `public_html/admin/` in cPanel.
