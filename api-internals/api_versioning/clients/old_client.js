async function main() {

    const response = await fetch(
        "http://127.0.0.1:8080/api/v1/tickets"
    );

    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    const tickets = await response.json();

    tickets.forEach(ticket => {

        console.log({
            title: ticket.title,
            reporter: ticket.reporterName.toUpperCase()
        });
    });
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});