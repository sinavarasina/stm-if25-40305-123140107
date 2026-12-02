from hello import hello


def test_hello_default() -> None:
    assert hello() == "Hello, World from Python!"


def test_hello_custom_name() -> None:
    assert hello("Pyodide") == "Hello, Pyodide from Python!"
