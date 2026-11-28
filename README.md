# Blog

Personal blog by Muhammed Sufyan, hosted on GitHub Pages. Plain HTML and CSS, no build step.

- `index.html` lists posts.
- `posts/<slug>/index.html` holds each post.

To add a post, copy `posts/think-different/` to `posts/<new-slug>/`, edit the text, and add a card for it in `index.html`.

To move to a custom subdomain later, add a `CNAME` file with the domain, point a DNS CNAME record at `sufyanansar.github.io`, and set the domain under Settings → Pages. All links are relative.
