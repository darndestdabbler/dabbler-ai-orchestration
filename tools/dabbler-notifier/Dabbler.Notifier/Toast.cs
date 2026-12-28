using Dabbler.Notifier.Core;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;

namespace Dabbler.Notifier;

/// <summary>A Windows toast under Dabbler's name, and its entry in the notification center.</summary>
internal static class Toast
{
    /// <param name="entry">Its tag in the notification center: a toast with the tag of an earlier one takes its place.</param>
    /// <param name="click">Handed back when the toast or its entry is clicked, even by a later run of the program.</param>
    /// <param name="gone">Told, on any thread, that the pop-up this returned has gone.</param>
    /// <returns>The pop-up, to be kept for as long as its going matters.</returns>
    public static object Show(string title, string body, string entry, string click = "", Action<object>? gone = null)
    {
        var content = new XmlDocument();
        // Silent, because the chime is played beside it.
        content.LoadXml("""<toast><visual><binding template="ToastGeneric"><text/><text/></binding></visual><audio silent="true"/></toast>""");
        content.DocumentElement.SetAttribute("launch", click);
        var lines = content.GetElementsByTagName("text");
        lines[0].InnerText = title;
        lines[1].InnerText = body;
        var popUp = new ToastNotification(content) { Tag = entry };
        if (gone is not null) popUp.Dismissed += (_, _) => gone(popUp);
        ToastNotificationManager.CreateToastNotifier(AppIdentity.Id).Show(popUp);
        return popUp;
    }
}
