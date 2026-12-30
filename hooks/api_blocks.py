"""How the methods of the REST API and the tools of the agents look.

The pages keep plain Markdown (a table, or a method in code), in every language; the build draws:

- a table whose first column is the HTTP method, or the method with its route: a list of endpoints;
- a paragraph that starts with a method (and names no other), as those that open the section of an endpoint: its bar;
- any other `GET /route`, or `GET` alone, in a text: the method with its colour;
- a table whose first column is the name of a tool (`orm_execute`): cards, with its name, its description (the second
  column) and the other columns as details. An empty cell is left out.
"""
import re

METHODS = "GET|POST|PUT|PATCH|DELETE|HEAD"
# a route after its methods: `GET /ping`, `POST/GET/DELETE {basePath}/mcp`, `DELETE …/files`
ROUTE = re.compile(rf"<code>((?:{METHODS})(?:[/|](?:{METHODS}))*)\s([/{{…][^<]*)</code>")
LONE_METHOD = re.compile(rf"<code>({METHODS})</code>")
LONE_METHODS = re.compile(rf"^(?:<code>(?:{METHODS})</code>(?: / )?)+$")
TOOL = re.compile(
    r"^<code>(?:orm|schema|stage|backup|export|gateway|docs|workbench|model|project|command|job|transaction|queries|"
    r"query|approval|admin)_[^<]*</code>"
)
# the first header of a table of tools, in each language of the wiki
TOOL_HEADERS = {"Tool", "Herramienta", "Ferramenta", "Werkzeug"}
YES = {"yes", "sí", "sim", "ja"}
NOTHING = {"", "—", "-"}

PRE = re.compile(r"(<pre\b.*?</pre>)", re.S)
TABLE = re.compile(r"<table>\s*<thead>(.*?)</thead>\s*<tbody>(.*?)</tbody>\s*</table>", re.S)
ROW = re.compile(r"<tr>(.*?)</tr>", re.S)
CELL = re.compile(r"<t[hd][^>]*>(.*?)</t[hd]>", re.S)
# what opens a section (after its heading, or the note under it), or names a route and says what it is (": …")
PARAGRAPH = re.compile(r"(?:(?<=</h2>\n)|(?<=</h3>\n)|(?<=</h4>\n)|(?<=</div>\n)|(?=<p><code>[^<]*</code>: ))<p>((?:\(([\d.]+)\) )?)(<code>(?:%s)\s[/{…][^<]*</code>)(.*?)</p>" % METHODS, re.S)


def badges(methods):
    return "".join(f'<span class="http-method http-{m.lower()}">{m}</span>' for m in re.findall(METHODS, methods))


def inline_routes(html):
    html = ROUTE.sub(lambda m: f'<code class="http-route">{badges(m[1])} {m[2]}</code>', html)
    return LONE_METHOD.sub(lambda m: f'<code class="http-route http-alone">{badges(m[1])}</code>', html)


def capital(html):
    """The first letter in upper case, when the text starts with one (not with code nor a name)."""
    return html[:1].upper() + html[1:]


def details(headers, cells, css):
    """The other columns: its header and its value; of a yes, the header alone."""
    items = []
    for header, cell in zip(headers, cells):
        if cell in NOTHING:
            continue
        if cell in YES:
            items.append(f'<li class="{css}-flag">{header}</li>')
        else:
            label = f'<span class="{css}-label">{header}</span> ' if header else ""
            items.append(f"<li>{label}<span>{inline_routes(cell)}</span></li>")
    return f'<ul class="{css}-details">{"".join(items)}</ul>' if items else ""


def endpoints(headers, rows):
    out = []
    for row in rows:
        if LONE_METHODS.match(row[0]):
            head, rest, names = f"{badges(row[0])}<span class=\"endpoint-path\">{row[1]}</span>", row[2:], headers[2:]
        else:
            head, rest, names = f'<span class="endpoint-path">{inline_routes(row[0])}</span>', row[1:], headers[1:]
        text = f'<div class="endpoint-text">{inline_routes(capital(rest[0]))}</div>' if rest and rest[0] not in NOTHING else ""
        verb = re.search(METHODS, row[0])[0].lower()
        out.append(
            f'<div class="endpoint endpoint-{verb}"><div class="endpoint-head">{head}</div>'
            f'{text}{details(names[1:], rest[1:], "endpoint")}</div>'
        )
    return f'<div class="endpoints">{"".join(out)}</div>'


def tools(headers, rows):
    out = []
    for row in rows:
        out.append(
            f'<div class="tool-card"><div class="tool-name">{row[0]}</div>'
            f'<div class="tool-text">{inline_routes(capital(row[1]))}</div>{details(headers[2:], row[2:], "tool")}</div>'
        )
    return f'<div class="tool-cards">{"".join(out)}</div>'


def table(match):
    headers = [c.strip() for c in CELL.findall(match[1])]
    rows = [[c.strip() for c in CELL.findall(r)] for r in ROW.findall(match[2])]
    if not rows or len(headers) < 2:
        return match[0]
    if headers[0] in TOOL_HEADERS and all(TOOL.match(r[0]) or r[0] == "<code>queries_list</code>" for r in rows):
        return tools(headers, rows)
    if all(LONE_METHODS.match(r[0]) for r in rows) or all(ROUTE.match(r[0]) for r in rows):
        return endpoints(headers, rows)
    return match[0]


def paragraph(match):
    _, since, route, rest = match.groups()
    # only one route, and a sentence after it: "… runs a query", "…: the storages"
    if ROUTE.search(rest) or not re.match(r":? (?!\(|<code>)", rest):
        return match[0]
    if re.match(r" (?:and|y|e|und|or|o|ou|oder)\b", rest):
        return match[0]
    methods, path = ROUTE.match(route).groups()
    version = f'<span class="endpoint-since">≥ {since}</span>' if since else ""
    return (
        f'<div class="endpoint endpoint-bar endpoint-{methods.split("/")[0].lower()}"><div class="endpoint-head">'
        f'{badges(methods)}<span class="endpoint-path"><code>{path}</code></span>{version}</div></div>'
        f'\n<p>{capital(rest.lstrip(": "))}</p>'
    )


def on_page_content(html, page, **_):
    parts = PRE.split(html)
    # a table may not have a <pre> inside: each part is whole
    for i in range(0, len(parts), 2):
        part = TABLE.sub(table, parts[i])
        part = PARAGRAPH.sub(paragraph, part)
        parts[i] = inline_routes(part)
    return "".join(parts)
