// Ascension · Ponte · Agenda: os compromissos de HOJE de uma agenda do Google viram tarefas no app.
// Lê só a agenda chamada "Ascension" (troque em Propriedades do script: AGENDA_NOME). Assim reunião de cliente,
// que fica na agenda principal, nunca entra no app nem na planilha de progresso.
var PONTE = PONTE || {};
function ag_agenda_(criar) {
  var nome = PropertiesService.getScriptProperties().getProperty("AGENDA_NOME") || "Ascension";
  var cs = CalendarApp.getCalendarsByName(nome);
  if (cs && cs.length) return cs[0];
  return criar ? CalendarApp.createCalendar(nome) : null;
}
PONTE.agenda = function () {
  var cal = ag_agenda_(false); if (!cal) return { eventos: [], aviso: "sem agenda Ascension" };
  var tz = Session.getScriptTimeZone() || "America/Sao_Paulo";
  var ini = new Date(); ini.setHours(0, 0, 0, 0); var fim = new Date(ini.getTime() + 864e5);
  return { dia: Utilities.formatDate(ini, tz, "yyyy-MM-dd"), eventos: cal.getEvents(ini, fim).slice(0, 12).map(function (ev) {
    var dia = ev.isAllDayEvent();
    return { id: String(ev.getId()) + "|" + ev.getStartTime().getTime(), t: String(ev.getTitle() || "Compromisso").slice(0, 80),
      h: dia ? "" : Utilities.formatDate(ev.getStartTime(), tz, "HH:mm"), min: dia ? 0 : Math.round((ev.getEndTime() - ev.getStartTime()) / 6e4) };
  }) };
};
// Rode UMA vez no editor: cria a agenda "Ascension" (se não existir) e o Treino seg/qua/sex às 19h, toda semana.
function criarTreino() {
  var cal = ag_agenda_(true);
  var ini = new Date(); ini.setHours(19, 0, 0, 0);
  while ([1, 3, 5].indexOf(ini.getDay()) < 0 || ini < new Date()) ini.setDate(ini.getDate() + 1);
  var fim = new Date(ini.getTime() + 60 * 6e4);
  var regra = CalendarApp.newRecurrence().addWeeklyRule().onlyOnWeekdays([CalendarApp.Weekday.MONDAY, CalendarApp.Weekday.WEDNESDAY, CalendarApp.Weekday.FRIDAY]);
  cal.createEventSeries("Treino", ini, fim, regra);
  Logger.log("Treino criado na agenda " + cal.getName() + " a partir de " + ini);
}
